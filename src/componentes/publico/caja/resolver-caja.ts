import { precioVigente } from '@/compartido/funciones/precio-vigente'
import type { CatalogoPublico, FotoPublica } from '@/compartido/tipos/catalogo'
import type { Verificados } from './almacen'
import type { Linea } from './guardada'

export type Renglon = Linea & { foto: FotoPublica | undefined } & (
    | { estado: 'vigente' | 'cambio_precio'; precioCentavos: number }
    | { estado: 'retirado'; precioCentavos: null }
  )
export type RenglonVigente = Exclude<Renglon, { estado: 'retirado' }>

/** La caja con los precios de `ahora`. Lo que confirmó el servidor manda sobre el catálogo ya cargado. */
export function resolverCaja(
  lineas: Linea[],
  { productos }: Pick<CatalogoPublico, 'productos'>,
  ahora: number,
  verificados: Verificados = {},
) {
  const renglones = lineas.map((l): Renglon => {
    const p = productos.find((x) => x.id === l.id)
    const enCatalogo = p ? precioVigente(p.precioCentavos, p.descuento, ahora).finalCentavos : null
    const precioCentavos = l.id in verificados ? verificados[l.id]! : enCatalogo
    const base = { ...l, foto: p?.fotos[0] }
    if (precioCentavos === null) return { ...base, estado: 'retirado', precioCentavos }
    const estado = precioCentavos === l.precioVistoCentavos ? 'vigente' : 'cambio_precio'
    return { ...base, estado, precioCentavos }
  })
  const vigentes = renglones.filter((r): r is RenglonVigente => r.estado !== 'retirado')
  return {
    renglones,
    /** Lo que se pide: sin los retirados. */
    vigentes,
    unidades: vigentes.reduce((suma, r) => suma + r.cantidad, 0),
    totalCentavos: vigentes.reduce((suma, r) => suma + r.precioCentavos * r.cantidad, 0),
  }
}
