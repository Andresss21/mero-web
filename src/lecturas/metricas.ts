import 'server-only'
import { and, asc, count, desc, eq, gte, inArray, isNotNull, notExists, sql, sum } from 'drizzle-orm'
import type { Metricas } from '@/compartido/tipos/panel'
import { base } from '@/infraestructura/base'
import { productos } from '@/modulos/catalogo/esquema'
import { consultaProductos, consultas, eventos } from '@/modulos/consultas/esquema'

const ZONA = sql.raw(`'America/El_Salvador'`)
/** El lunes de hace tres semanas, a las 00:00 de El Salvador. */
const desde = sql`(date_trunc('week', now() at time zone ${ZONA}) - interval '3 weeks') at time zone ${ZONA}`
const enPeriodo = gte(consultas.creadaEn, desde)
const total = count().as('total')

export const obtenerMetricas = (): Promise<Metricas> =>
  base.transaction(
    async (tx) => {
      const { rows: semanas } = await tx.execute<{ inicio: string; mensajes: number }>(sql`
        select to_char(s.inicio, 'YYYY-MM-DD') as inicio, count(c.id)::int as mensajes
        from generate_series(${desde} at time zone ${ZONA}, now() at time zone ${ZONA}, interval '1 week') as s(inicio)
        left join ${consultas} c on date_trunc('week', c.creada_en at time zone ${ZONA}) = s.inicio
        group by s.inicio order by s.inicio`)

      const vias = await tx
        .select({ via: consultas.via, mensajes: total })
        .from(consultas)
        .where(enPeriodo)
        .groupBy(consultas.via)
        .orderBy(desc(total), asc(consultas.via))

      const [cajas] = await tx
        .select({ iniciadas: count() })
        .from(eventos)
        .where(and(eq(eventos.tipo, 'caja_iniciada'), gte(eventos.creadoEn, desde)))
      const iniciadas = cajas!.iniciadas
      const terminadas = vias.find((v) => v.via === 'caja')?.mensajes ?? 0

      const noEncuentran = await tx
        .select({ termino: sql<string>`${eventos.termino}`, veces: total })
        .from(eventos)
        .where(and(eq(eventos.tipo, 'busqueda_sin_resultado'), gte(eventos.creadoEn, desde)))
        .groupBy(eventos.termino)
        .orderBy(desc(total), asc(eventos.termino))
        .limit(4)

      const unidades = sum(consultaProductos.cantidad).mapWith(Number)
      const masPedidos = await tx
        // Un producto borrado conserva su nombre en la consulta.
        .select({
          id: sql<string | null>`max(${consultaProductos.productoId}::text)`,
          nombre: sql<string>`max(${consultaProductos.nombre})`,
          unidades,
        })
        .from(consultaProductos)
        .innerJoin(consultas, eq(consultas.id, consultaProductos.consultaId))
        .where(enPeriodo)
        .groupBy(sql`coalesce(${consultaProductos.productoId}::text, ${consultaProductos.nombre})`)
        .orderBy(desc(unidades), asc(sql`max(${consultaProductos.nombre})`))
        .limit(4)

      const sinConsultas = await tx
        .select({ id: productos.id, nombre: productos.nombre })
        .from(productos)
        .where(
          and(
            productos.enCatalogo,
            notExists(
              tx
                .select({ uno: sql`1` })
                .from(consultaProductos)
                .innerJoin(consultas, eq(consultas.id, consultaProductos.consultaId))
                .where(and(eq(consultaProductos.productoId, productos.id), enPeriodo)),
            ),
          ),
        )
        .orderBy(asc(productos.nombre))

      const usos = await tx
        .select({ uso: sql<string>`${consultas.uso}`, pedidos: total })
        .from(consultas)
        .where(and(eq(consultas.via, 'presupuesto'), isNotNull(consultas.uso), enPeriodo))
        .groupBy(consultas.uso)
        .orderBy(desc(total), asc(consultas.uso))
      const [monto] = await tx
        .select({ centavos: consultas.montoCentavos, total })
        .from(consultas)
        .where(and(eq(consultas.via, 'presupuesto'), isNotNull(consultas.montoCentavos), enPeriodo))
        .groupBy(consultas.montoCentavos)
        .orderBy(desc(total), desc(consultas.montoCentavos))
        .limit(1)

      const recientes = await tx.select().from(consultas).orderBy(desc(consultas.creadaEn)).limit(6)
      const lineas = await tx
        .select()
        .from(consultaProductos)
        .where(
          inArray(
            consultaProductos.consultaId,
            recientes.map((c) => c.id),
          ),
        )
        .orderBy(asc(consultaProductos.linea))

      return {
        semanas,
        vias,
        cajas: {
          iniciadas,
          terminadas,
          porcentaje: iniciadas ? Math.min(100, Math.round((terminadas / iniciadas) * 100)) : null,
        },
        noEncuentran,
        masPedidos,
        sinConsultas,
        presupuesto: { usos, montoMasFrecuente: monto?.centavos ?? null },
        ultimos: recientes.map(({ id, creadaEn, ...c }) => ({
          ...c,
          creadaEn: creadaEn.toISOString(),
          productos: lineas
            .filter((l) => l.consultaId === id)
            .map(({ nombre, cantidad }) => ({ nombre, cantidad })),
        })),
      }
    },
    { isolationLevel: 'repeatable read', accessMode: 'read only' },
  )
