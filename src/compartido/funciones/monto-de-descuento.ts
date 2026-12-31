export type FormaDeDescuento = {
  tipo: 'porcentaje' | 'monto'
  /** Centésimas de punto si es porcentaje (10 % es 1000); centavos si es monto. */
  valor: number
}

/** Centavos que se rebajan, o `null` si no aplica: sin precio, sin rebaja o si el producto quedara gratis. */
export function montoDeDescuento(precioCentavos: number | null, { tipo, valor }: FormaDeDescuento) {
  const total = precioCentavos ?? 0
  const centavos = tipo === 'monto' ? valor : Math.round((total * valor) / 10_000)
  return centavos > 0 && centavos < total ? centavos : null
}
