/** Sin 0, 1, I, L, O ni U: se confunden al leerlos o dictarlos. */
const ALFABETO = '23456789ABCDEFGHJKMNPQRSTVWXYZ'

export const PATRON_DE_CODIGO = new RegExp(`^M-[${ALFABETO}]{5}$`)

/** `M-7K2QF` */
export function crearCodigo() {
  let codigo = 'M-'
  while (codigo.length < 7) {
    const [azar] = crypto.getRandomValues(new Uint8Array(1))
    // 240 es múltiplo de 30: descartar el resto evita que unas letras salgan más que otras.
    if (azar! < 240) codigo += ALFABETO[azar! % ALFABETO.length]
  }
  return codigo
}
