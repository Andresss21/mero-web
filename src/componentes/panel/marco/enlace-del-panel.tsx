'use client'
import Link from 'next/link'
import type { ComponentProps } from 'react'
import { useSalida } from './salida'

/** Un enlace que pregunta antes de perder lo escrito. */
export function EnlaceDelPanel({
  href,
  ...resto
}: Omit<ComponentProps<typeof Link>, 'href'> & { href: string }) {
  const { alNavegar } = useSalida()
  return <Link {...resto} href={href} onNavigate={alNavegar(href)} />
}
