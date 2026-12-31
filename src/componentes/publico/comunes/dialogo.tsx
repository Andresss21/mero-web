'use client'
import { useLayoutEffect, useRef } from 'react'
import { detenerScroll } from '../movimiento/scroll-suave'
import css from './dialogo.module.css'

type Props = {
  abierto: boolean
  alCerrar: () => void
  /** Lo que anuncian los lectores de pantalla. */
  nombre: string
  className?: string
  children: React.ReactNode
}

/** El navegador se encarga del foco, de Escape y de bloquear lo que queda detrás. */
export function Dialogo({ abierto, alCerrar, nombre, className = '', children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    if (!abierto) return
    const dialogo = ref.current!
    dialogo.showModal()
    detenerScroll(true)
    return () => {
      dialogo.close()
      detenerScroll(false)
    }
  }, [abierto])
  return (
    <dialog
      ref={ref}
      className={`${css.dialogo} ${className}`}
      aria-label={nombre}
      data-lenis-prevent
      onClose={alCerrar}
      onClick={(e) => e.target === e.currentTarget && alCerrar()}
    >
      {children}
    </dialog>
  )
}

export const BotonCerrar = ({ alCerrar, nombre }: { alCerrar: () => void; nombre: string }) => (
  <button type="button" className={css.cerrar} aria-label={nombre} onClick={alCerrar}>
    <i />
    <i />
  </button>
)
