import type { Metadata } from 'next'
import { Ajustes } from '@/componentes/panel/ajustes/ajustes'
import { Pantalla } from '@/componentes/panel/basicos/pantalla'

export const metadata: Metadata = { title: 'Ajustes' }

export default function Pagina() {
  return (
    <Pantalla titulo="Ajustes">
      <Ajustes />
    </Pantalla>
  )
}
