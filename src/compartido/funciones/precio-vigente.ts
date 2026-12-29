import type { Descuento } from '../tipos/catalogo'

/**
 * Precio que se cobra a la hora indicada, en milisegundos. Ignora un descuento vencido o que no
 * deja un precio mayor que cero.
 */
export function precioVigente(precioCentavos: number, descuento: Descuento | null, ahora: number) {
  const aplica =
    descuento !== null &&
    descuento.centavos > 0 &&
    descuento.centavos < precioCentavos &&
    (descuento.fin === null || Date.parse(descuento.fin) > ahora)
  return aplica
    ? { finalCentavos: precioCentavos - descuento.centavos, descuentoCentavos: descuento.centavos }
    : { finalCentavos: precioCentavos, descuentoCentavos: null }
}

/** Próximo momento en que vence un descuento, en milisegundos, o `null`. */
export function proximoVencimiento(productos: { descuento: Descuento | null }[], ahora: number) {
  const fines = productos
    .map((p) => (p.descuento?.fin ? Date.parse(p.descuento.fin) : NaN))
    .filter((fin) => fin > ahora)
  return fines.length ? Math.min(...fines) : null
}
