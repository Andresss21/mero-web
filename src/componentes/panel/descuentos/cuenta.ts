import { dinero } from '@/compartido/funciones/dinero'
import { textoDeFecha } from '@/compartido/funciones/fechas'
import { montoDeDescuento, type FormaDeDescuento } from '@/compartido/funciones/monto-de-descuento'
import { precioVigente } from '@/compartido/funciones/precio-vigente'
import type { ProductoDelPanel } from '@/compartido/tipos/panel'

/** Lo que dice cada producto: su precio, el descuento que tiene o cómo quedaría con el nuevo. */
export function lineaDeDescuento(
  p: ProductoDelPanel & { precioCentavos: number },
  nuevo: { escogido: boolean; forma: FormaDeDescuento | null },
  ahora: number,
) {
  const precio = dinero(p.precioCentavos)
  if (nuevo.escogido && nuevo.forma) {
    const monto = montoDeDescuento(p.precioCentavos, nuevo.forma)
    if (monto === null) return { detalle: `${precio} → no se aplica` }
    const final = p.precioCentavos - monto
    const costo = p.interno?.costoCentavos ? p.interno.costoCentavos + (p.interno.envioCentavos ?? 0) : 0
    return { detalle: `${precio} → ${dinero(final)}`, etiqueta: final < costo ? 'Bajo el costo' : undefined }
  }
  const { finalCentavos, descuentoCentavos } = precioVigente(p.precioCentavos, p.descuento, ahora)
  if (descuentoCentavos === null) return { detalle: precio }
  const fin = p.descuento?.fin ? `Hasta el ${textoDeFecha(p.descuento.fin)}` : 'Sin fecha de fin'
  return {
    detalle: `${precio} → ${dinero(finalCentavos)}. ${fin}`,
    etiqueta: `-${dinero(descuentoCentavos)}`,
  }
}
