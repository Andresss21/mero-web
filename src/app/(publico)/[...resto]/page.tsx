import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

export const metadata: Metadata = { title: 'No existe | Mero' }

/**
 * Toda dirección que no existe. No es un `not-found` en la raíz porque Next.js lo incluye en todas las
 * páginas, también en las del panel.
 */
export default function PaginaNoExiste() {
  notFound()
}
