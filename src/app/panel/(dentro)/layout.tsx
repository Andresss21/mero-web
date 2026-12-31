import { Suspense } from 'react'
import { MantenerSesion } from '@/componentes/panel/acceso/sesion'
import { Cargando } from '@/componentes/panel/basicos/cargando'
import { Vacio } from '@/componentes/panel/basicos/vacio'
import { Marco, Permisos } from '@/componentes/panel/marco/marco'
import { ProveedorDelPanel } from '@/componentes/panel/marco/panel'
import { Reintentar } from '@/componentes/panel/marco/reintentar'
import { obtenerPanel } from '@/entradas/panel/general'
import { entrarAlPanel } from '@/seguridad/entrar-al-panel'

// La sesión se lee dentro de Suspense: fuera, Next.js detiene la compilación.
export default function Dentro({ children }: { children: React.ReactNode }) {
  return (
    <Marco>
      <Suspense fallback={<Cargando />}>
        <ConDatos>{children}</ConDatos>
      </Suspense>
    </Marco>
  )
}

async function ConDatos({ children }: { children: React.ReactNode }) {
  const actor = await entrarAlPanel()
  if (!actor)
    return (
      <>
        <Permisos valor={[]} />
        <Vacio titulo="No se cuenta con permiso para esto" />
      </>
    )

  const r = await obtenerPanel()
  if (!r.ok)
    return (
      <Vacio titulo="No se pudo cargar" texto={r.mensaje}>
        <Reintentar />
      </Vacio>
    )

  return (
    <ProveedorDelPanel datos={r.datos} hora={new Date().toISOString()}>
      <MantenerSesion />
      <Permisos valor={r.datos.permisos} />
      {children}
    </ProveedorDelPanel>
  )
}
