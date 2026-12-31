import { calcularPrecio } from '@/calculo/calcular-precio'
import type { DatosPanel, ProductoDelPanel, Regla } from '@/compartido/tipos/panel'
import type { guardarRegla } from '@/entradas/panel/precios'
import { contar } from '../estado/contar'
import { leerImporte } from '../estado/leer-importe'
import { textoDeImporte } from '../estado/texto-de-importe'
import { describirRegla } from '../negocio/regla'

/** Lo que se escribe en el editor. Los valores son texto: `leerImporte` los convierte. */
export type BorradorDeRegla = Pick<
  Regla,
  'nombre' | 'tipo' | 'valorPorProducto' | 'incluyeEnvio' | 'terminacion'
> & {
  version?: number
  valor: string
  /** Los que quedan con la regla, por `id` y siempre en orden. El texto es su valor propio, o vacío. */
  productos: Record<string, string>
}

export const productosDe = (regla: Pick<Regla, 'id'>, { productos }: Pick<DatosPanel, 'productos'>) =>
  productos.filter((p) => p.interno?.reglaId === regla.id)

export function borradorDe(regla: Regla | null, datos: DatosPanel): BorradorDeRegla {
  if (!regla)
    return {
      nombre: '',
      tipo: 'porcentaje',
      valor: '',
      valorPorProducto: false,
      incluyeEnvio: true,
      terminacion: '95',
      productos: {},
    }
  const { version, nombre, tipo, valor, valorPorProducto, incluyeEnvio, terminacion } = regla
  return {
    version,
    nombre,
    tipo,
    valor: textoDeImporte(valor),
    valorPorProducto,
    incluyeEnvio,
    terminacion,
    productos: enOrden(productosDe(regla, datos).map((p) => [p.id, textoDeImporte(p.interno?.valorPropio)])),
  }
}

/** Así, quitar uno y volver a agregarlo no cuenta como un cambio. */
const enOrden = (pares: [string, string][]) =>
  Object.fromEntries(pares.toSorted(([a], [b]) => (a < b ? -1 : 1)))

export const conProducto = (productos: BorradorDeRegla['productos'], id: string, propio = '') =>
  enOrden([...Object.entries(productos).filter(([otro]) => otro !== id), [id, propio]])

export const sinProducto = (productos: BorradorDeRegla['productos'], id: string) =>
  enOrden(Object.entries(productos).filter(([otro]) => otro !== id))

const propioDe = (b: BorradorDeRegla, id: string) =>
  b.valorPorProducto && b.productos[id]?.trim() ? leerImporte(b.productos[id]) : null

/** La regla como la usaría el servidor, o `null` si su valor todavía no se entiende. */
export function reglaEscrita(b: BorradorDeRegla) {
  const valor = leerImporte(b.valor)
  const { tipo, valorPorProducto, incluyeEnvio, terminacion } = b
  return valor === null ? null : { tipo, valor, valorPorProducto, incluyeEnvio, terminacion }
}

export const hayNumerosMalEscritos = (b: BorradorDeRegla) =>
  [b.valor, ...(b.valorPorProducto ? Object.values(b.productos) : [])].some(
    (x) => x.trim() && leerImporte(x) === null,
  )

/** El precio que tendrá un producto al guardar. Al salir de la regla conserva el que tiene. */
export function precioNuevo(b: BorradorDeRegla, p: ProductoDelPanel) {
  const regla = reglaEscrita(b)
  if (!regla || !(p.id in b.productos)) return p.precioCentavos
  const { costoCentavos = null, envioCentavos = null } = p.interno ?? {}
  return calcularPrecio(costoCentavos, envioCentavos, regla, propioDe(b, p.id))
}

export function armarEnvio(
  id: string,
  b: BorradorDeRegla,
  datos: DatosPanel,
): Parameters<typeof guardarRegla>[0] {
  const visto = ({ id, version }: ProductoDelPanel) => ({ id, version })
  return {
    id,
    ...(b.version && { version: b.version }),
    nombre: b.nombre,
    ...reglaEscrita(b)!,
    productos: datos.productos
      .filter((p) => p.id in b.productos)
      .map((p) => ({ ...visto(p), valorPropio: propioDe(b, p.id) })),
    salen: productosDe({ id }, datos)
      .filter((p) => !(p.id in b.productos))
      .map(visto),
  }
}

/** Qué cambió otra persona. */
export function describirCambios(antes: BorradorDeRegla, despues: BorradorDeRegla) {
  const calculo = (b: BorradorDeRegla) => {
    const regla = reglaEscrita(b)
    return regla ? describirRegla(regla) : ''
  }
  const cuantos = (b: BorradorDeRegla) => contar(Object.keys(b.productos).length, 'producto', 'productos')
  const cambio = (que: string, a: string, b: string) => (a === b ? [] : [`${que}: antes ${a}, ahora ${b}.`])
  const frases = [
    ...cambio('El nombre', antes.nombre, despues.nombre),
    ...cambio('El cálculo', calculo(antes), calculo(despues)),
    ...cambio('Los productos', cuantos(antes), cuantos(despues)),
  ]
  // El mismo número, pero otros productos u otros valores.
  return frases.length ? frases : ['Cambiaron los productos de la regla o sus valores.']
}
