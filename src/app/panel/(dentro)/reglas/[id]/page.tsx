import type { Metadata } from 'next'
import { EditarRegla } from '@/componentes/panel/reglas/editor'

export const metadata: Metadata = { title: 'Editar regla' }

export default async function Pagina({ params }: PageProps<'/panel/reglas/[id]'>) {
  return <EditarRegla id={(await params).id} />
}
