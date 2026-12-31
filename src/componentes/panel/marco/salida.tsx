'use client'
import { useRouter } from 'next/navigation'
import { createContext, use, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Boton } from '../basicos/boton'
import { Dialogo } from '../basicos/dialogo'

type Salida = {
  /** Anota un borrador sin guardar y cómo descartarlo. Devuelve cómo quitarlo de la lista. */
  registrar: (id: string, descartar: () => void) => () => void
  hayCambios: () => boolean
  /** Hace `irse`, o pregunta antes si hay algo sin guardar. */
  pedir: (irse: () => void) => void
  /** Para `onNavigate` de un `Link`. */
  alNavegar: (ruta: string) => (e: { preventDefault: () => void }) => void
}
const Contexto = createContext<Salida | null>(null)

export function useSalida() {
  const salida = use(Contexto)
  if (!salida) throw new Error('useSalida solo funciona dentro del marco del panel.')
  return salida
}

/** Pregunta antes de perder lo escrito: menú, enlaces, cerrar sesión, botón Atrás y cerrar la pestaña. */
export function ProveedorDeSalida({ children }: { children: ReactNode }) {
  const [pendiente, setPendiente] = useState<{ irse: () => void } | null>(null)
  const borradores = useRef(new Map<string, () => void>())
  const router = useRouter()

  const salida = useMemo<Salida>(() => {
    const hayCambios = () => borradores.current.size > 0
    return {
      hayCambios,
      registrar: (id, descartar) => {
        borradores.current.set(id, descartar)
        return () => void borradores.current.delete(id)
      },
      pedir: (irse) => (hayCambios() ? setPendiente({ irse }) : irse()),
      alNavegar: (ruta) => (e) => {
        if (!hayCambios()) return
        e.preventDefault()
        setPendiente({ irse: () => router.push(ruta) })
      },
    }
  }, [router])

  useEffect(() => {
    const alCerrarPestana = (e: BeforeUnloadEvent) => {
      if (salida.hayCambios()) e.preventDefault()
    }
    // Atrás y Adelante. En un navegador sin Navigation API no se pregunta.
    const navegacion = 'navigation' in window ? window.navigation : undefined
    const alMoverse = (e: NavigateEvent) => {
      if (e.navigationType !== 'traverse' || !e.cancelable || !salida.hayCambios()) return
      e.preventDefault()
      const { key } = e.destination
      setPendiente({ irse: () => void navegacion?.traverseTo(key) })
    }
    addEventListener('beforeunload', alCerrarPestana)
    navegacion?.addEventListener('navigate', alMoverse)
    return () => {
      removeEventListener('beforeunload', alCerrarPestana)
      navegacion?.removeEventListener('navigate', alMoverse)
    }
  }, [salida])

  const seguir = () => setPendiente(null)
  return (
    <Contexto value={salida}>
      {children}
      {pendiente && (
        <Dialogo titulo="Hay cambios sin guardar" alCerrar={seguir}>
          <p>Al salir de esta pantalla, los cambios se pierden.</p>
          <div>
            <Boton onClick={seguir}>Seguir editando</Boton>
            <Boton
              variante="secundario"
              onClick={() => {
                // Next.js guarda oculta la pantalla: sin vaciarlo, lo descartado volvería a aparecer.
                for (const descartar of borradores.current.values()) descartar()
                borradores.current.clear()
                setPendiente(null)
                pendiente.irse()
              }}
            >
              Salir sin guardar
            </Boton>
          </div>
        </Dialogo>
      )}
    </Contexto>
  )
}
