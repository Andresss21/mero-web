'use client'
import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { Boton } from './boton'
import css from './dialogo.module.css'

/**
 * Se dibuja solo mientras está abierto. El navegador encierra el foco y lo devuelve al botón que lo abrió.
 * Es una ventana, salvo con `cabecera`: entonces ocupa la pantalla, con esa cabecera y «Cerrar».
 */
export function Dialogo(p: {
  titulo: string
  cabecera?: ReactNode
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
      className={p.cabecera ? css.pantalla : css.ventana}
      aria-label={p.titulo}
      onCancel={(e) => {
        e.preventDefault()
        p.alCerrar()
      }}
    >
      {p.cabecera ? (
        <div className={css.cabecera}>
          {p.cabecera}
          <Boton variante="texto" onClick={p.alCerrar}>
            Cerrar
          </Boton>
        </div>
      ) : (
        <h2>{p.titulo}</h2>
      )}
      {p.children}
    </dialog>
  )
}
