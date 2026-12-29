/** Minúsculas, sin tildes y sin espacios de más. */
export const normalizar = (texto: string) =>
  texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim()

const soloLetrasYNumeros = (texto: string) => normalizar(texto).replace(/[^a-z0-9]/g, '')

/** Identifica una marca aunque se escriba distinto: «TP-Link» y «TP Link» dan `tplink`. */
export const claveDeMarca = soloLetrasYNumeros

/** Si el texto contiene todas las palabras de la búsqueda, en cualquier orden y sin importar guiones. */
export function coincide(texto: string, busqueda: string) {
  const completo = normalizar(texto)
  const compacto = soloLetrasYNumeros(texto)
  return normalizar(busqueda)
    .split(' ')
    .every((palabra) => {
      const clave = soloLetrasYNumeros(palabra)
      return completo.includes(palabra) || (clave !== '' && compacto.includes(clave))
    })
}
