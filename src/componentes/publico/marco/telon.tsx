'use client'
import gsap from 'gsap'
import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { Mero } from '../comunes/mero'
import css from './telon.module.css'

/** Si la página nueva no llega, el telón se levanta igual, en segundos. */
const LIMITE = 1.5

let cubrir: ((navegar: () => void) => boolean) | null = null

/** Navega detrás del telón. `false`: no hay telón que bajar, y se navega como siempre. */
export const conTelon = (navegar: () => void) => cubrir?.(navegar) ?? false

/** Cubre la pantalla al pasar de una página a otra con un enlace. Con «atrás» no aparece. */
export function Telon() {
  const ref = useRef<HTMLDivElement>(null)
  const descubrir = useRef<(() => void) | null>(null)
  const ruta = usePathname()

  useEffect(() => {
    const telon = ref.current!
    const mero = telon.firstElementChild!
    let enUso = false
    let limite: gsap.core.Tween | undefined
    const levantar = () => {
      descubrir.current = null
      limite?.kill()
      gsap
        .timeline({
          onComplete: () => {
            enUso = false
          },
        })
        .to(mero, { yPercent: 100, duration: 0.25, ease: 'power2.in' }, 0.18)
        .to(telon, { yPercent: -101, duration: 0.6, ease: 'power4.inOut' }, '-=.08')
        .set(telon, { autoAlpha: 0 })
    }
    cubrir = (navegar) => {
      if (enUso || matchMedia('(prefers-reduced-motion: reduce)').matches) return false
      enUso = true
      gsap
        .timeline({
          onComplete: () => {
            descubrir.current = levantar
            limite = gsap.delayedCall(LIMITE, levantar)
            navegar()
          },
        })
        .set(telon, { autoAlpha: 1 })
        .fromTo(telon, { yPercent: 101 }, { yPercent: 0, duration: 0.55, ease: 'power4.inOut' }, 0)
        .fromTo(mero, { yPercent: 70 }, { yPercent: 0, duration: 0.4, ease: 'back.out(1.8)' }, 0.32)
      return true
    }
    return () => {
      cubrir = null
      limite?.kill()
      gsap.killTweensOf([telon, mero])
      gsap.set([telon, mero], { clearProps: 'all' })
    }
  }, [])

  // La página nueva ya está puesta.
  useEffect(() => descubrir.current?.(), [ruta])

  return (
    <div className={css.telon} aria-hidden="true" ref={ref}>
      <Mero pose="asoma" />
    </div>
  )
}
