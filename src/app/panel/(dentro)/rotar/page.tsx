import type { Metadata } from 'next'
import { Rotar } from '@/componentes/panel/rotar/rotar'

export const metadata: Metadata = { title: 'Rotar el catálogo' }

export default function Pagina() {
  return <Rotar />
}
