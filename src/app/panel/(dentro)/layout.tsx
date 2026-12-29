import { Suspense } from 'react'
import { MantenerSesion, Salir } from '@/componentes/panel/acceso/sesion'
import { entrarAlPanel } from '@/seguridad/entrar-al-panel'

// La sesión se lee dentro de Suspense: fuera, Next.js detiene la compilación.
export default function Dentro({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<p>Cargando…</p>}>
      <ConSesion>{children}</ConSesion>
    </Suspense>
  )
}

async function ConSesion({ children }: { children: React.ReactNode }) {
  const actor = await entrarAlPanel()
  return (
    <>
      <MantenerSesion />
      <header>
        {actor?.nombre} <Salir />
      </header>
      {actor ? children : <p>No se cuenta con permiso para esto.</p>}
    </>
  )
}
