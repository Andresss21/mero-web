import { useSyncExternalStore } from 'react'
import { cambiarDireccion } from '../comunes/direccion'

export const RUTA = '/catalogo'

const suscribir = (avisar: () => void) => {
  addEventListener('hashchange', avisar)
  addEventListener('popstate', avisar)
  return () => {
    removeEventListener('hashchange', avisar)
    removeEventListener('popstate', avisar)
  }
}

/** La categoría vive en la dirección, `/catalogo#redes`: se puede compartir y «atrás» la recupera. */
export function useCategoria(ids: string[]) {
  const enDireccion = useSyncExternalStore(
    suscribir,
    () => location.hash.slice(1),
    () => '',
  )
  return ids.includes(enDireccion) ? enDireccion : ''
}

/** Desde la cinta: no suma un paso a «atrás». `#todo` conserva lo buscado; sin `#` se empieza de cero. */
export const elegirCategoria = (id: string) => cambiarDireccion(`${RUTA}#${id || 'todo'}`, 'reemplazar')
