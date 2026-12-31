import { useSyncExternalStore } from 'react'

// Una sola pausa para todo lo que se mueve en bucle. Dura lo que la visita.
let enPausa = false
const oyentes = new Set<() => void>()

export const hayPausa = () => enPausa

export function pausar(valor: boolean) {
  if (valor === enPausa) return
  enPausa = valor
  oyentes.forEach((avisar) => avisar())
}

/** Devuelve cómo dejar de escuchar. */
export function alCambiarPausa(avisar: () => void) {
  oyentes.add(avisar)
  return () => {
    oyentes.delete(avisar)
  }
}

export const usePausa = () => useSyncExternalStore(alCambiarPausa, hayPausa, () => false)
