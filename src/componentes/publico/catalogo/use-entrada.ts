import gsap from 'gsap'
import { useLayoutEffect, useRef, type RefObject } from 'react'

const CUANTAS = 12

/** Al cambiar de categoría, las primeras tarjetas entran una tras otra. */
export function useEntrada(ref: RefObject<HTMLElement | null>, categoria: string) {
  const anterior = useRef(categoria)
  useLayoutEffect(() => {
    if (anterior.current === categoria) return
    anterior.current = categoria
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const tarjetas = [...ref.current!.querySelectorAll('[data-parte=fila] > *')].slice(0, CUANTAS)
    const entrada = gsap.from(tarjetas, {
      y: 46,
      opacity: 0,
      duration: 0.55,
      stagger: 0.045,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
    })
    return () => {
      entrada.revert()
    }
  }, [ref, categoria])
}
