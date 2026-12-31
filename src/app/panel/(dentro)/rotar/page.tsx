import type { Metadata } from 'next'
import { Rotar } from '@/componentes/panel/rotar/rotar'

export const metadata: Metadata = { title: 'Rotar el catálogo' }

export default async function Pagina({ searchParams }: PageProps<'/panel/rotar'>) {
  const { salen } = await searchParams
  return <Rotar salen={typeof salen === 'string' ? salen.split(',') : []} />
}
