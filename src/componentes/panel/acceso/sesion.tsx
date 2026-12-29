'use client'
import { useEffect } from 'react'
import { cambiarDeSesion, pedir } from './pedir'

/** Renueva la sesión al abrir el panel. Se hace desde aquí porque una pantalla no puede escribir cookies. */
export function MantenerSesion() {
  useEffect(() => {
    fetch('/api/auth/get-session').catch(() => {})
  }, [])
  return null
}

export function Salir() {
  return (
    <button
      type="button"
      onClick={async () => {
        await pedir('/sign-out')
        cambiarDeSesion('/panel/entrar')
      }}
    >
      Cerrar sesión
    </button>
  )
}
