import type { Metadata } from 'next'
import { EditarProducto } from '@/componentes/panel/ficha/ficha'

export const metadata: Metadata = { title: 'Editar producto' }

export default async function Pagina({ params }: PageProps<'/panel/producto/[id]'>) {
  return <EditarProducto id={(await params).id} />
}
