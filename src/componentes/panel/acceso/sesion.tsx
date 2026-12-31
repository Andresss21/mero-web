'use client'
import { useEffect } from 'react'

/** Renueva la sesión al abrir el panel. Se hace desde aquí porque una pantalla no puede escribir cookies. */
export function MantenerSesion() {
  useEffect(() => {
    fetch('/api/auth/get-session').catch(() => {})
  }, [])
  return null
}
