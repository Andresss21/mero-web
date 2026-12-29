import 'server-only'
import { and, count, eq, gt, sql } from 'drizzle-orm'
import { MAXIMO_CENTAVOS } from '@/compartido/funciones/dinero'
import { normalizar } from '@/compartido/funciones/texto'
import type { Registro } from '@/compartido/tipos/consultas'
import { base } from '@/infraestructura/base'
import { consultaProductos, consultas, eventos } from './esquema'

/** Por hora. Lo que pasa de aquí se descarta sin avisar: solo son métricas. */
const TOPE_CONSULTAS = 200
const TOPE_EVENTOS = 500
const LARGO = 60

/** Un correo o un teléfono, también si viene separado: `7000-0000`. */
const pareceDatoPersonal = (texto: string) => /@|(\d[\s.-]?){7}/.test(texto)
const sinDatosPersonales = (texto: string) => (pareceDatoPersonal(texto) ? null : texto.slice(0, LARGO))

/** En minúsculas y sin tildes, para contar juntas las búsquedas iguales. `null` si no se debe guardar. */
export const limpiarTermino = (texto: string) => sinDatosPersonales(normalizar(texto)) || null

type Consulta = Extract<Registro, { tipo: 'consulta' }>
type Evento = Exclude<Registro, Consulta>
type Linea = { productoId: string; nombre: string; precioCentavos: number; cantidad: number }

const haceUnaHora = sql`now() - interval '1 hour'`

/** `lineas`: con el nombre y el precio que puso el servidor. */
export async function registrarConsulta(c: Consulta, lineas: Linea[]) {
  const total = lineas.reduce((suma, l) => suma + l.precioCentavos * l.cantidad, 0)
  if (total > MAXIMO_CENTAVOS || (c.via === 'caja' && !lineas.length)) return
  await base.transaction(async (tx) => {
    const [recientes] = await tx
      .select({ total: count() })
      .from(consultas)
      .where(gt(consultas.creadaEn, haceUnaHora))
    if (recientes!.total >= TOPE_CONSULTAS) return
    const guardadas = await tx
      .insert(consultas)
      .values({
        id: c.id,
        codigo: c.codigo,
        via: c.via,
        ...(c.via === 'caja' && { totalCentavos: total }),
        ...(c.via === 'presupuesto' && {
          busca: sinDatosPersonales(c.busca),
          uso: sinDatosPersonales(c.uso),
          montoCentavos: c.montoCentavos,
        }),
        ...(c.via === 'otro_modelo' && {
          categoriaId: c.categoriaId,
          termino: c.termino && limpiarTermino(c.termino),
        }),
      })
      // Un reintento, o un código que ya salió.
      .onConflictDoNothing()
      .returning({ id: consultas.id })
    if (guardadas.length && lineas.length)
      await tx
        .insert(consultaProductos)
        .values(lineas.map((l, i) => ({ consultaId: c.id, linea: i + 1, ...l })))
  })
}

export async function registrarEvento(e: Evento) {
  const termino = e.tipo === 'busqueda_sin_resultado' ? limpiarTermino(e.termino) : null
  if (e.tipo === 'busqueda_sin_resultado' && !termino) return
  const [recientes] = await base
    .select({ total: count() })
    .from(eventos)
    .where(and(eq(eventos.tipo, e.tipo), gt(eventos.creadoEn, haceUnaHora)))
  if (recientes!.total < TOPE_EVENTOS)
    await base.insert(eventos).values({ id: e.id, tipo: e.tipo, termino }).onConflictDoNothing()
}
