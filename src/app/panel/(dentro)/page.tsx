import type { Metadata } from 'next'
import { Inicio } from '@/componentes/panel/inicio/inicio'

export const metadata: Metadata = { title: 'Inicio' }

export default function Pagina() {
  return <Inicio />
}
