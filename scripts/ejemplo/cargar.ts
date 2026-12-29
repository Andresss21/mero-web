import { inArray, sql } from 'drizzle-orm'
import { fechaLocal, instanteDesdeElSalvador } from '../../src/compartido/funciones/fechas'
import { precioVigente } from '../../src/compartido/funciones/precio-vigente'
import { base, type Tx } from '../../src/infraestructura/base'
import { productosCompletos, type ProductoCompleto } from '../../src/lecturas/productos'
import { fotos } from '../../src/modulos/archivos/esquema'
import { marcas } from '../../src/modulos/catalogo/esquema'
import { marcasPorNombre } from '../../src/modulos/catalogo'
import { consultaProductos, consultas, eventos } from '../../src/modulos/consultas/esquema'
import { leerPortada } from '../../src/modulos/portada'
import { todasLasReglas } from '../../src/modulos/precios'
import { aplicar } from '../../src/operaciones/estado'
import { conRegla } from '../../src/operaciones/precio-de-regla'
import * as d from './datos'

const DIA = 24 * 60 * 60 * 1000
const COLUMNAS = { version: 0, posicion: 0, unidades: null, descuento: null } as const

/** Dentro de seis días a las 6:00 p. m., como en el diseño. */
const finDelDescuento = () =>
  instanteDesdeElSalvador(`${fechaLocal(new Date(Date.now() + 6 * DIA)).slice(0, 10)}T18:00`)!.toISOString()

const idDeProducto = (foto: string) => d.id(4, d.PRODUCTOS.findIndex((p) => p.foto === foto) + 1)

/** Espera a que termine lo que se esté guardando en el dashboard. */
const enFila = <T>(trabajo: (tx: Tx) => Promise<T>) =>
  base.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(1)`)
    return trabajo(tx)
  })

function producto(e: (typeof d.PRODUCTOS)[number], i: number, marcaId: string): ProductoCompleto {
  const p: ProductoCompleto = {
    ...COLUMNAS,
    id: d.id(4, i + 1),
    nombre: e.nombre,
    marcaId,
    descripcion: e.descripcion,
    categoriaId: e.categoria,
    fotoId: d.FOTOS[i]!.id,
    posicion: i + 1,
    color: e.color ?? 'azul',
    anchoCaja: e.ancho,
    enCatalogo: !e.fuera,
    costoCentavos: e.costo,
    envioCentavos: e.envio,
    reglaId: null,
    valorPropio: null,
    precioCentavos: e.precio ?? null,
    descuento: e.descuento
      ? { centavos: e.descuento, fin: e.foto === 'mp251' ? finDelDescuento() : null }
      : null,
  }
  return e.regla ? conRegla(p, d.REGLAS[e.regla], e.propio ?? null) : p
}

/** Agrega lo que falte. No toca lo que ya está, aunque se haya editado. */
export const cargar = () =>
  enFila(async (tx) => {
    // Alguien pudo crear antes una de estas marcas desde el dashboard.
    const deAntes = await marcasPorNombre(tx, d.MARCAS)
    const porNombre = new Map(deAntes.map((m) => [m.nombre.toLowerCase(), m.id]))
    const marcasNuevas = d.MARCAS.flatMap((nombre, i) =>
      porNombre.has(nombre.toLowerCase()) ? [] : [{ id: d.id(1, i + 1), nombre, activa: true, version: 0 }],
    )
    for (const m of marcasNuevas) porNombre.set(m.nombre.toLowerCase(), m.id)

    const reglas = await todasLasReglas(tx)
    const productos = await productosCompletos(
      tx,
      d.PRODUCTOS.map((_, i) => d.id(4, i + 1)),
    )
    const falta = (lista: { id: string }[]) => (x: { id: string }) => !lista.some((y) => y.id === x.id)
    const nuevos = d.PRODUCTOS.map((e, i) => producto(e, i, porNombre.get(e.marca.toLowerCase())!)).filter(
      falta(productos),
    )
    const portada = await leerPortada(tx)
    const conDestacados = [...portada]
    d.PRODUCTOS.forEach((e, i) => {
      if (e.puesto && !portada[e.puesto - 1] && nuevos.some((p) => p.id === d.id(4, i + 1)))
        conDestacados[e.puesto - 1] = d.id(4, i + 1)
    })

    await tx.insert(fotos).values(d.FOTOS).onConflictDoNothing()
    await aplicar(
      tx,
      { marcas: [], reglas: [], productos: [], portada },
      {
        marcas: marcasNuevas,
        reglas: Object.values(d.REGLAS).filter(falta(reglas)),
        productos: nuevos,
        portada: conDestacados,
      },
    )
    await cargarConsultas(tx)
    return nuevos.length
  })

/** Pone al día las fechas de las consultas de ejemplo y el descuento que vence. No toca lo demás. */
export const renovar = () =>
  enFila(async (tx) => {
    await borrarConsultas(tx)
    await cargarConsultas(tx)
    const [mp251] = await productosCompletos(tx, [idDeProducto('mp251')])
    if (!mp251) return
    const descuento = { centavos: 1500, fin: finDelDescuento() }
    await aplicar(tx, { productos: [mp251] }, { productos: [{ ...mp251, descuento }] })
  })

/** Borra todos los productos, reglas, marcas y métricas, también los que no son de ejemplo. */
export async function vaciar() {
  await enFila(async (tx) => {
    await tx.delete(consultas)
    await tx.delete(eventos)
    await aplicar(
      tx,
      {
        productos: await productosCompletos(tx),
        reglas: await todasLasReglas(tx),
        marcas: await tx
          .select({ id: marcas.id, nombre: marcas.nombre, activa: marcas.activa, version: marcas.version })
          .from(marcas),
        portada: await leerPortada(tx),
      },
      { productos: [], reglas: [], marcas: [], portada: Array(5).fill(null) },
    )
  })
}

const TOTAL = d.SEMANAS.reduce((a, b) => a + b, 0)
const EVENTOS = d.CAJAS_INICIADAS + d.NO_ENCONTRADOS.reduce((suma, [, veces]) => suma + veces, 0)
const ids = (grupo: number, cuantos: number) => Array.from({ length: cuantos }, (_, i) => d.id(grupo, i + 1))

async function borrarConsultas(tx: Tx) {
  await tx.delete(consultas).where(inArray(consultas.id, ids(5, TOTAL)))
  await tx.delete(eventos).where(inArray(eventos.id, ids(6, EVENTOS)))
}

async function cargarConsultas(tx: Tx) {
  const ahora = Date.now()
  const hoy = instanteDesdeElSalvador(`${fechaLocal(new Date(ahora)).slice(0, 10)}T00:00`)!
  // `getUTCDay` sirve porque la medianoche de El Salvador cae a las 6:00 del mismo día en UTC.
  const lunes = hoy.getTime() - ((hoy.getUTCDay() + 6) % 7) * DIA
  /** Reparte `cuantos` en una semana; en la actual, hasta ahora. */
  const enSemana = (semana: number, i: number, cuantos: number) => {
    const inicio = lunes + (semana - 3) * 7 * DIA
    const fin = Math.min(inicio + 7 * DIA, ahora)
    return new Date(inicio + ((fin - inicio) * (i + 0.5)) / cuantos)
  }
  const fechas = d.SEMANAS.flatMap((cuantos, s) =>
    Array.from({ length: cuantos }, (_, i) => enSemana(s, i, cuantos)),
  )

  const guardados = new Map((await productosCompletos(tx)).map((p) => [p.id, p]))
  const mensajes = [
    ...d.CAJAS.map((cosas) => ({ via: 'caja' as const, cosas })),
    ...d.PRESUPUESTOS.map(([busca, uso, dolares]) => ({
      via: 'presupuesto' as const,
      busca,
      uso,
      montoCentavos: dolares * 100,
    })),
    ...d.OTROS_MODELOS.map((o) => ({ via: 'otro_modelo' as const, ...o })),
    ...Array.from({ length: d.CONTACTOS }, () => ({ via: 'contacto' as const })),
  ]
  const lineas: (typeof consultaProductos.$inferInsert)[] = []
  const filas = mensajes.map((m, i): typeof consultas.$inferInsert => {
    const { cosas = [], ...resto } = { cosas: undefined, ...m }
    const suyas = cosas.flatMap((foto) => {
      const p = guardados.get(idDeProducto(foto))
      return p?.precioCentavos ? [{ p, centavos: precioVigente(p.precioCentavos, p.descuento, ahora) }] : []
    })
    suyas.forEach(({ p, centavos }, n) =>
      lineas.push({
        consultaId: d.id(5, i + 1),
        linea: n + 1,
        productoId: p.id,
        nombre: p.nombre,
        precioCentavos: centavos.finalCentavos,
        cantidad: 1,
      }),
    )
    return {
      ...resto,
      id: d.id(5, i + 1),
      codigo: codigo(i),
      ...(m.via === 'caja' && {
        totalCentavos: suyas.reduce((suma, x) => suma + x.centavos.finalCentavos, 0),
      }),
      // 25 no tiene divisores en común con 48: mezcla las vías entre las semanas.
      creadaEn: fechas[(i * 25) % TOTAL]!,
    }
  })
  const nuevas = await tx
    .insert(consultas)
    .values(filas)
    .onConflictDoNothing()
    .returning({ id: consultas.id })
  const suyas = lineas.filter((l) => nuevas.some((c) => c.id === l.consultaId))
  if (suyas.length) await tx.insert(consultaProductos).values(suyas)

  const sueltos = [
    ...Array.from({ length: d.CAJAS_INICIADAS }, () => ({ tipo: 'caja_iniciada' as const })),
    ...d.NO_ENCONTRADOS.flatMap(([termino, veces]) =>
      Array.from({ length: veces }, () => ({ tipo: 'busqueda_sin_resultado' as const, termino })),
    ),
  ]
  await tx
    .insert(eventos)
    .values(sueltos.map((e, i) => ({ ...e, id: d.id(6, i + 1), creadoEn: enSemana(i % 4, i % 11, 11) })))
    .onConflictDoNothing()
}

/** Distinto para cada mensaje y con las letras permitidas. */
function codigo(i: number) {
  const letras = '23456789ABCDEFGHJKMNPQRSTVWXYZ'
  let resto = (i + 1) * 15_485_863 // Un primo: los códigos vecinos no se parecen.
  let texto = 'M-7'
  for (let n = 0; n < 4; n++, resto = Math.floor(resto / 30)) texto += letras[resto % 30]
  return texto
}
