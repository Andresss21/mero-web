import type { Metadata } from 'next'
import { Suspense } from 'react'
import { Cargando } from '@/componentes/panel/basicos/cargando'
import { Alerta } from '@/componentes/panel/basicos/mensaje'
import { Pantalla } from '@/componentes/panel/basicos/pantalla'
import { Reintentar } from '@/componentes/panel/marco/reintentar'
import { VistaDeMetricas } from '@/componentes/panel/metricas/metricas'
import { obtenerMetricas } from '@/entradas/panel/general'

export const metadata: Metadata = { title: 'Métricas' }

export default function Pagina() {
  return (
    <Pantalla titulo="Métricas">
      <Suspense fallback={<Cargando />}>
        <ConDatos />
      </Suspense>
    </Pantalla>
  )
}

async function ConDatos() {
  const r = await obtenerMetricas()
  if (r.ok) return <VistaDeMetricas metricas={r.datos} />
  return (
    <>
      <Alerta>{r.mensaje}</Alerta>
      <Reintentar />
    </>
  )
}
