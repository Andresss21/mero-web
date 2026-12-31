'use client'
import { useEffect, useId, useState } from 'react'
import { useSalida } from '../marco/salida'
import { combinar, igual } from './combinar'

/**
 * Lo escrito y todavía no guardado. `inicial` es lo que hay en el servidor e incluye `version`, si la
 * tiene: así viaja la que se vio al empezar. Mientras no se escriba nada, el valor sigue al servidor.
 */
export function useBorrador<T extends object>(inicial: T) {
  const [edicion, setEdicion] = useState<{ base: T; valor: T } | null>(null)
  const { registrar } = useSalida()
  const id = useId()
  const sucio = edicion !== null

  const editar = (base: T, valor: T) => setEdicion(igual(base, valor) ? null : { base, valor })
  const { base, valor } = edicion ?? { base: inicial, valor: inicial }

  useEffect(() => (sucio ? registrar(id, () => setEdicion(null)) : undefined), [sucio, registrar, id])

  return {
    valor,
    /** Lo que había al empezar a escribir. */
    base,
    sucio,
    cambiar: (campos: Partial<T>) => editar(base, { ...valor, ...campos }),
    reiniciar: () => setEdicion(null),
    /** Si otra persona guardó mientras se escribía: cómo estaba y cómo quedó. */
    ajeno: sucio && !igual(base, inicial) ? { antes: base, despues: inicial } : null,
    /** Conserva lo escrito sobre lo que guardó la otra persona. */
    seguir: () => editar(inicial, combinar(base, inicial, valor)),
  }
}
export type Borrador<T extends object> = ReturnType<typeof useBorrador<T>>
