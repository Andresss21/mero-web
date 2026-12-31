'use client'
import { useState, type ReactNode } from 'react'
import { Boton } from '../basicos/boton'
import { Mensaje } from '../basicos/mensaje'
import css from './acceso.module.css'

/** Bloquea el botón mientras espera y muestra lo que devuelva `enviar`. */
export function Formulario(p: {
  boton: string
  enviar: (campos: Record<string, string>) => Promise<string | undefined>
  children: ReactNode
}) {
  const [mensaje, setMensaje] = useState<string>()
  const [enviando, setEnviando] = useState(false)
  return (
    <form
      className={css.formulario}
      onSubmit={async (e) => {
        e.preventDefault()
        const campos = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>
        setMensaje(undefined)
        setEnviando(true)
        setMensaje(await p.enviar(campos))
        setEnviando(false)
      }}
    >
      {p.children}
      <div className={css.enviar}>
        <div role="alert">{mensaje && <Mensaje tono="alerta">{mensaje}</Mensaje>}</div>
        <Boton type="submit" ocupado={enviando && 'Un momento…'}>
          {p.boton}
        </Boton>
      </div>
    </form>
  )
}
