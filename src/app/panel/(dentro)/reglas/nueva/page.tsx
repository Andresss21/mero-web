import type { Metadata } from 'next'
import { EditorDeRegla } from '@/componentes/panel/reglas/editor'

export const metadata: Metadata = { title: 'Crear regla' }

export default function Pagina() {
  return <EditorDeRegla />
}
