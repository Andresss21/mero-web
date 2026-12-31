'use client'
import { createContext, use, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Enlace } from '../basicos/boton'
import { Dialogo } from '../basicos/dialogo'

/** El servidor permite deshacer durante una hora. */
const PLAZO = 60 * 60 * 1000

export type Aviso = { texto: string; cambioId?: string }
type SinSesion = 'SIN_SESION' | 'FALTA_SEGUNDO_FACTOR'

const Acciones = createContext<{
  avisar: (texto: string, cambioId?: string) => void
  pedirSesion: (motivo: SinSesion) => void
} | null>(null)
const Actual = createContext<{ aviso: Aviso | null; cerrar: () => void }>({ aviso: null, cerrar: () => {} })

export const useAvisoActual = () => use(Actual)

export function useAvisos() {
  const acciones = use(Acciones)
  if (!acciones) throw new Error('useAvisos solo funciona dentro del marco del panel.')
  return acciones
}

export function ProveedorDeAvisos({ children }: { children: ReactNode }) {
  const [aviso, setAviso] = useState<Aviso | null>(null)
  const [sinSesion, pedirSesion] = useState<SinSesion | null>(null)
  const acciones = useMemo(
    () => ({ avisar: (texto: string, cambioId?: string) => setAviso({ texto, cambioId }), pedirSesion }),
    [],
  )

  useEffect(() => {
    if (!aviso) return
    const reloj = setTimeout(() => setAviso(null), PLAZO)
    return () => clearTimeout(reloj)
  }, [aviso])

  return (
    <Acciones value={acciones}>
      <Actual value={{ aviso, cerrar: () => setAviso(null) }}>{children}</Actual>
      {sinSesion && (
        <Dialogo
          titulo={sinSesion === 'SIN_SESION' ? 'La sesión venció' : 'Falta el segundo factor'}
          alCerrar={() => pedirSesion(null)}
        >
          <p>Lo escrito sigue en esta pantalla. Al terminar en la otra pestaña, se puede guardar.</p>
          <Enlace
            variante="principal"
            href={sinSesion === 'SIN_SESION' ? '/panel/entrar' : '/panel/segundo-factor'}
            target="_blank"
            onClick={() => pedirSesion(null)}
          >
            Abrir en otra pestaña
          </Enlace>
        </Dialogo>
      )}
    </Acciones>
  )
}
