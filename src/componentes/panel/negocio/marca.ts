import { claveDeMarca } from '@/compartido/funciones/texto'
import type { Marca } from '@/compartido/tipos/panel'

/** La marca que ya existe con ese nombre, aunque se escriba distinto. */
export const buscarMarca = <M extends Marca>(texto: string, marcas: M[]) => {
  const clave = claveDeMarca(texto)
  return clave ? marcas.find((m) => claveDeMarca(m.nombre) === clave) : undefined
}
