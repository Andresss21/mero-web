import 'server-only'
import { isDeepStrictEqual } from 'node:util'
import type { Marca, Regla } from '@/compartido/tipos/panel'
import type { Permiso } from '@/compartido/tipos/permisos'
import type { Tx } from '@/infraestructura/base'
import type { Evento } from '@/infraestructura/cache'
import type { ProductoCompleto } from '@/lecturas/productos'
import { marcarUso } from '@/modulos/archivos'
import { activarInventario } from '@/modulos/bitacora'
import {
  borrarMarcas,
  borrarProductos,
  guardarMarcas,
  guardarProductos,
  ordenarProductos,
} from '@/modulos/catalogo'
import { guardarUnidades } from '@/modulos/inventario'
import { llenarPuestos, vaciarPuestos, type Portada } from '@/modulos/portada'
import { borrarReglas, guardarCostos, guardarReglas } from '@/modulos/precios'

/**
 * La parte de los datos que toca una operación. La operación lee cómo está, dice cómo debe quedar y
 * `aplicar` escribe la diferencia. Así, deshacer es pedir que vuelva a quedar como estaba.
 * Lo que no viene no se toca.
 */
export type Estado = {
  productos?: ProductoCompleto[]
  reglas?: Regla[]
  marcas?: Marca[]
  portada?: Portada
  /** Ids de cada categoría, en su orden. */
  orden?: Record<string, string[]>
  inventarioActivo?: boolean
}

type ConVersion = { id: string; version: number }
type Diferencia<T> = { guardar: T[]; borrar: string[]; antes: T[] }

function comparar<T extends ConVersion>(antes: T[] = [], despues: T[] = []): Diferencia<T> {
  const previos = new Map(antes.map((x) => [x.id, x]))
  const guardar = despues
    .filter((x) => !isDeepStrictEqual(x, previos.get(x.id)))
    // Lo que se vuelve a crear al deshacer sigue desde la versión que tenía.
    .map((x) => ({ ...x, version: (previos.get(x.id) ?? x).version + 1 }))
  const quedan = new Set(despues.map((x) => x.id))
  const borrar = antes.filter((x) => !quedan.has(x.id)).map((x) => x.id)
  const tocados = new Set([...borrar, ...guardar.map((x) => x.id)])
  return { guardar, borrar, antes: antes.filter((x) => tocados.has(x.id)) }
}

/** Con `antes` y `despues` reducidos a lo que cambió, o `null` si no cambió nada. */
export type Cambiado = { antes: Estado; despues: Estado; permisos: Permiso[]; eventos: Evento[] }

/** Un registro nuevo lleva `version: 0`. Las demás versiones las pone esta función. */
export async function aplicar(tx: Tx, antes: Estado, despues: Estado): Promise<Cambiado | null> {
  const marcas = comparar(antes.marcas, despues.marcas)
  const reglas = comparar(antes.reglas, despues.reglas)
  const productos = comparar(antes.productos, despues.productos)
  const categorias = Object.keys(despues.orden ?? {}).filter(
    (c) => !isDeepStrictEqual(antes.orden?.[c], despues.orden![c]),
  )
  const portada = [antes.portada, despues.portada] as const
  const cambiaPortada = !!portada[0] && !!portada[1] && !isDeepStrictEqual(...portada)
  const cambiaInventario = antes.inventarioActivo !== despues.inventarioActivo

  // El orden importa: una clave foránea rechaza lo que apunte a algo que aún no existe o ya no está.
  if (marcas.guardar.length) await guardarMarcas(tx, marcas.guardar)
  if (reglas.guardar.length) await guardarReglas(tx, reglas.guardar)
  if (cambiaPortada) await vaciarPuestos(tx, portada[0]!, portada[1]!)
  if (productos.borrar.length) await borrarProductos(tx, productos.borrar)
  if (productos.guardar.length) {
    await guardarProductos(
      tx,
      productos.guardar.map(
        ({ costoCentavos: _c, envioCentavos: _e, reglaId: _r, valorPropio: _v, unidades: _u, ...p }) => p,
      ),
    )
    await guardarCostos(
      tx,
      productos.guardar.map(({ id, costoCentavos, envioCentavos, reglaId, valorPropio }) => ({
        id,
        costoCentavos,
        envioCentavos,
        reglaId,
        valorPropio,
      })),
    )
    await guardarUnidades(tx, productos.guardar)
  }
  for (const c of categorias) await ordenarProductos(tx, despues.orden![c]!)
  if (cambiaPortada) await llenarPuestos(tx, portada[0]!, portada[1]!)
  if (reglas.borrar.length) await borrarReglas(tx, reglas.borrar)
  if (marcas.borrar.length) await borrarMarcas(tx, marcas.borrar)
  const usaba = new Set(productos.antes.flatMap((p) => p.fotoId ?? []))
  const usa = new Set(productos.guardar.flatMap((p) => p.fotoId ?? []))
  await marcarUso(
    tx,
    [...usa].filter((f) => !usaba.has(f)),
    [...usaba].filter((f) => !usa.has(f)),
  )
  if (cambiaInventario) await activarInventario(tx, despues.inventarioActivo!)

  const hay = (d: Diferencia<unknown>) => d.guardar.length + d.borrar.length > 0
  const deCatalogo = hay(productos) || hay(reglas) || categorias.length > 0
  if (!deCatalogo && !hay(marcas) && !cambiaPortada && !cambiaInventario) return null

  const partes = (lado: 'antes' | 'guardar', e: Estado): Estado => ({
    ...(hay(productos) && { productos: productos[lado] }),
    ...(hay(reglas) && { reglas: reglas[lado] }),
    ...(hay(marcas) && { marcas: marcas[lado] }),
    ...(cambiaPortada && { portada: e.portada }),
    ...(categorias.length && { orden: Object.fromEntries(categorias.map((c) => [c, e.orden![c]!])) }),
    ...(cambiaInventario && { inventarioActivo: e.inventarioActivo }),
  })
  const eventos: Evento[] = [
    ...(deCatalogo ? ['catalogo.cambio' as const] : []),
    ...(cambiaPortada ? ['portada.cambio' as const] : []),
    ...(hay(marcas) ? ['marcas.cambio' as const] : []),
  ]
  const permisos = new Set<Permiso>()
  if (hay(marcas) || categorias.length || productos.borrar.length) permisos.add('catalogo:escribir')
  if (hay(reglas)) permisos.add('precios:escribir')
  if (cambiaInventario) permisos.add('ajustes:escribir')
  // Dejar libre un puesto es parte de sacar un producto del catálogo.
  if (cambiaPortada && portada[1]!.some((id, i) => id !== null && id !== portada[0]![i]))
    permisos.add('portada:escribir')
  for (const p of productos.guardar) {
    const previo = productos.antes.find((x) => x.id === p.id)
    if (!isDeepStrictEqual(soloPrecio(p), previo ? soloPrecio(previo) : SIN_PRECIO))
      permisos.add('precios:escribir')
    if (!previo || !isDeepStrictEqual(sinPrecio(p), sinPrecio(previo))) permisos.add('catalogo:escribir')
  }
  return {
    antes: partes('antes', antes),
    despues: partes('guardar', despues),
    permisos: [...permisos],
    eventos,
  }
}

const soloPrecio = (p: Omit<ProductoCompleto, 'id'> | typeof SIN_PRECIO) => ({
  precioCentavos: p.precioCentavos,
  descuento: p.descuento,
  costoCentavos: p.costoCentavos,
  envioCentavos: p.envioCentavos,
  reglaId: p.reglaId,
  valorPropio: p.valorPropio,
})
const SIN_PRECIO = {
  precioCentavos: null,
  descuento: null,
  costoCentavos: null,
  envioCentavos: null,
  reglaId: null,
  valorPropio: null,
}
const sinPrecio = (p: ProductoCompleto) => ({ ...p, ...SIN_PRECIO, version: 0 })
