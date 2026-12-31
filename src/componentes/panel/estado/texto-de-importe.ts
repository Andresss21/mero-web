/** Lo contrario de `leerImporte`: lo guardado, como se escribiría en un campo. */
export const textoDeImporte = (centesimas: number | null | undefined) =>
  centesimas === null || centesimas === undefined ? '' : (centesimas / 100).toFixed(2)
