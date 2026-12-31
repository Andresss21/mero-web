import type { Metadata } from 'next'
import { Reglas } from '@/componentes/panel/reglas/reglas'

export const metadata: Metadata = { title: 'Reglas de precio' }

export default function Pagina() {
  return <Reglas />
}
