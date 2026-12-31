'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { conTelon } from '../marco/telon'
import { irA } from '../movimiento/scroll-suave'
import { cambiarDireccion } from './direccion'

type Props = Omit<React.ComponentProps<typeof Link>, 'href' | 'onNavigate'> & { href: string }

/**
 * Entre páginas navega Next.js, detrás del telón. Dentro de la misma, lleva a la sección con scroll suave. Un `href` que
 * empieza con `#` apunta al marco, igual en todas las páginas: no cambia la dirección.
 */
export function EnlaceInterno({ href, ...resto }: Props) {
  const [ruta, seccion] = href.split('#')
  const actual = usePathname()
  const router = useRouter()
  return (
    <Link
      {...resto}
      href={href}
      onNavigate={(e) => {
        if (ruta && ruta !== actual) {
          if (conTelon(() => router.push(href))) e.preventDefault()
          return
        }
        e.preventDefault()
        if (ruta) cambiarDireccion(href, href === actual + location.hash ? 'reemplazar' : 'sumar')
        irA(seccion)
      }}
    />
  )
}
