import type { Metadata } from 'next'
import { SegundoFactor } from '@/componentes/panel/acceso/segundo-factor'

export const metadata: Metadata = { title: 'Segundo factor' }

export default function Pagina() {
  return (
    <>
      <h1>Segundo factor</h1>
      <SegundoFactor />
    </>
  )
}
