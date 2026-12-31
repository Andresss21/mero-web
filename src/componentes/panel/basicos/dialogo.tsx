'use client'
import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { Boton } from './boton'
import css from './dialogo.module.css'

/**
 * Se dibuja solo mientras está abierto. El navegador encierra el foco y lo devuelve al botón que lo abrió.
 * `cabecera` reemplaza al título a la vista; `titulo` siempre se anuncia.
 */
export function Dialogo(p: {
  titulo: string
  cabecera: ReactNode
  alCerrar: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialogo = ref.current!
    dialogo.showModal()
    return () => dialogo.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className={css.pantalla}
      aria-label={p.titulo}
      onCancel={(e) => {
        e.preventDefault()
        p.alCerrar()
      }}
    >
      <div className={css.cabecera}>
        {p.cabecera}
        <Boton variante="texto" onClick={p.alCerrar}>
          Cerrar
        </Boton>
      </div>
      {p.children}
    </dialog>
  )
}
