import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useEffectEvent, useLayoutEffect, type RefObject } from 'react'

const CONDICIONES = {
  siempre: 'all',
  quieto: '(prefers-reduced-motion: reduce)',
  movil: '(max-width: 860px)',
}
type Condiciones = Record<keyof typeof CONDICIONES, boolean>
type Limpieza = void | (() => void)

/**
 * Monta animaciones de GSAP dentro de `ref` y las deshace al salir. Vuelve a montarlas si cambia el
 * tamaño o la preferencia de movimiento. Es de layout porque Next.js oculta la página anterior en vez
 * de quitarla: la limpieza debe ocurrir en ese momento. Lo que no sea de GSAP lo limpia la función que
 * devuelva `montar`.
 */
export function useAnimacion(ref: RefObject<HTMLElement | null>, montar: (c: Condiciones) => Limpieza) {
  const alMontar = useEffectEvent(montar)
  useLayoutEffect(() => {
    gsap.registerPlugin(ScrollTrigger)
    const medios = gsap.matchMedia(ref)
    medios.add(CONDICIONES, (contexto) => alMontar(contexto.conditions as Condiciones))
    return () => medios.revert()
  }, [ref])
}
