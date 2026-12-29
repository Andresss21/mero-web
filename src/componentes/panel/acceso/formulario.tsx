'use client'
import { useState, type ReactNode } from 'react'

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
      <p role="alert">{mensaje}</p>
      <button disabled={enviando}>{p.boton}</button>
    </form>
  )
}
