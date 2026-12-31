import type { Metadata } from 'next'
import { Descuentos } from '@/componentes/panel/descuentos/descuentos'

export const metadata: Metadata = { title: 'Descuentos' }

export default function Pagina() {
  return <Descuentos />
}
