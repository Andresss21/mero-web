import type { Metadata } from 'next'
import { Ficha } from '@/componentes/panel/ficha/ficha'

export const metadata: Metadata = { title: 'Agregar producto' }

export default function Pagina() {
  return <Ficha />
}
