'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { irA } from '../movimiento/scroll-suave'
import { cambiarDireccion } from './direccion'

type Props = Omit<React.ComponentProps<typeof Link>, 'href' | 'onNavigate'> & { href: string }

/**
 * Entre páginas navega Next.js. Dentro de la misma, lleva a la sección con scroll suave. Un `href` que
 * empieza con `#` apunta al marco, igual en todas las páginas: no cambia la dirección.
 */
export function EnlaceInterno({ href, ...resto }: Props) {
  const [ruta, seccion] = href.split('#')
  const actual = usePathname()
  return (
    <Link
      {...resto}
      href={href}
      onNavigate={(e) => {
        if (ruta && ruta !== actual) return
        e.preventDefault()
        if (ruta) cambiarDireccion(href, href === actual + location.hash ? 'reemplazar' : 'sumar')
        irA(seccion)
      }}
    />
  )
}
