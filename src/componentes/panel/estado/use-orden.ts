'use client'
import { useRef, useState } from 'react'
import type { Resultado } from '@/compartido/tipos/resultado'
import { igual } from './combinar'
import { mover } from './mover'
import { useGuardar } from './use-guardar'

/**
 * Una lista que se ordena y se guarda sola. Lo movido se ve al instante; lo que se mueva mientras se guarda
 * se junta en el envío siguiente. Si el servidor no lo acepta, la lista vuelve a como estaba.
 */
export function useOrden<T>(
  guardada: T[],
  accion: (orden: { antes: T[]; despues: T[] }) => Promise<Resultado<unknown>>,
) {
  const { guardar, falla } = useGuardar(accion)
  const [movida, setMovida] = useState<T[] | null>(null)
  /** Lo último que se pidió, o `null` si no se está guardando. */
  const deseada = useRef<T[] | null>(null)
  const lista = movida ?? guardada

  const enviar = (antes: T[], despues: T[]) => {
    const terminar = () => {
      deseada.current = null
      setMovida(null)
    }
    const alGuardar = () => {
      const ultima = deseada.current!
      if (igual(ultima, despues)) terminar()
      else enviar(despues, ultima)
    }
    guardar({ antes, despues }, alGuardar, terminar)
  }

  const poner = (nueva: T[]) => {
    if (igual(nueva, lista)) return
    const guardando = deseada.current !== null
    deseada.current = nueva
    setMovida(nueva)
    if (!guardando) enviar(lista, nueva)
  }
  return { lista, falla, poner, mover: (de: number, a: number) => poner(mover(lista, de, a)) }
}
