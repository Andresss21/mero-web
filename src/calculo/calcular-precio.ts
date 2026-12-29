import type { Regla } from '@/compartido/tipos/panel'

type ReglaDePrecio = Pick<Regla, 'tipo' | 'valor' | 'valorPorProducto' | 'incluyeEnvio' | 'terminacion'>

/**
 * Precio desde el costo, en centavos. `null` si falta el costo. Con una regla de valor propio, un
 * producto que no lo tiene usa el valor inicial de la regla.
 */
export function calcularPrecio(
  costoCentavos: number | null,
  envioCentavos: number | null,
  regla: ReglaDePrecio,
  valorPropio: number | null,
) {
  if (costoCentavos === null || costoCentavos <= 0) return null
  const base = costoCentavos + (regla.incluyeEnvio ? (envioCentavos ?? 0) : 0)
  const valor = regla.valorPorProducto ? (valorPropio ?? regla.valor) : regla.valor
  const precio = regla.tipo === 'porcentaje' ? Math.round((base * (10_000 + valor)) / 10_000) : base + valor
  return terminar(precio, regla.terminacion)
}

/** Sube al siguiente precio con esa terminación. */
function terminar(centavos: number, terminacion: Regla['terminacion']) {
  if (terminacion === 'exacta') return centavos
  const candidato = Math.floor(centavos / 100) * 100 + Number(terminacion)
  return candidato >= centavos ? candidato : candidato + 100
}
