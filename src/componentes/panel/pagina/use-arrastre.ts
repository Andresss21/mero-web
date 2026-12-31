'use client'
import { useState, type DragEvent } from 'react'

/** Ordenar con el mouse. Cada lista tiene el suyo: no se puede soltar en otra. */
export function useArrastre(mover: (de: number, a: number) => void) {
  const [de, setDe] = useState<number | null>(null)
  const [sobre, setSobre] = useState<number | null>(null)
  const terminar = () => {
    setDe(null)
    setSobre(null)
  }
  return (i: number) => ({
    'data-sobre': (de !== null && de !== i && sobre === i) || undefined,
    onDragStart: (e: DragEvent) => {
      e.dataTransfer.effectAllowed = 'move'
      setDe(i)
    },
    onDragOver: (e: DragEvent) => {
      if (de === null) return
      e.preventDefault()
      setSobre(i)
    },
    onDrop: (e: DragEvent) => {
      if (de === null) return
      e.preventDefault()
      mover(de, i)
      terminar()
    },
    onDragEnd: terminar,
  })
}
