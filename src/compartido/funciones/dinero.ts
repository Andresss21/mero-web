/** El entero más grande que guarda la base. */
export const MAXIMO_CENTAVOS = 2_147_483_647

const partes = (centavos: number) => {
  const absoluto = Math.abs(centavos)
  const entero = String(Math.floor(absoluto / 100)).replace(/\B(?=(\d{3})+$)/g, ',')
  return {
    entero: `${centavos < 0 ? '-' : ''}$${entero}`,
    centavos: String(absoluto % 100).padStart(2, '0'),
  }
}

/** `{ entero: '$279', centavos: '95' }`, para las tarjetas que los muestran en tamaños distintos. */
export const partesDeDinero = partes

/** `$1,279.95` */
export const dinero = (centavos: number) => {
  const p = partes(centavos)
  return `${p.entero}.${p.centavos}`
}

/**
 * Lee lo que se escribe en un campo: `279.95`, `$1,279.9`, `80`. Devuelve `null` si no es un importe
 * claro: `279,95` se rechaza porque la coma separa miles.
 */
export function leerDinero(texto: string) {
  const m = /^\$?\s*(\d+|\d{1,3}(?:,\d{3})+)(?:\.(\d{0,2}))?$/.exec(texto.trim())
  if (!m) return null
  const centavos = Number(m[1]!.replaceAll(',', '')) * 100 + Number((m[2] ?? '').padEnd(2, '0'))
  return centavos <= MAXIMO_CENTAVOS ? centavos : null
}
