import type { Metadata } from 'next'
import { EditarLaPagina } from '@/componentes/panel/pagina/pagina'

export const metadata: Metadata = { title: 'Editar la página' }

export default function Pagina() {
  return <EditarLaPagina />
}
