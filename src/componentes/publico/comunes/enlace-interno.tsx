'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

type Props = Omit<React.ComponentProps<typeof Link>, 'href' | 'scroll'> & { href: string }

/** Dentro de la misma página, el recorrido hasta la sección lo hace Lenis; entre páginas, Next.js. */
export function EnlaceInterno({ href, ...resto }: Props) {
  const [ruta, seccion] = href.split('#')
  const aqui = usePathname() === ruta && seccion !== undefined
  return <Link {...resto} href={href} scroll={!aqui} />
}
