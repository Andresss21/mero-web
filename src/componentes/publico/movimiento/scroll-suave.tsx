'use client'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { useEffect } from 'react'

let lenis: Lenis | null = null

/** Mientras hay un diálogo abierto. */
export const detenerScroll = (detener: boolean) => (detener ? lenis?.stop() : lenis?.start())

/** Sin animación. */
export const saltarA = (y: number) => lenis?.scrollTo(y, { immediate: true, force: true })

/** Lleva a una sección, o arriba si no existe. El foco va también, para seguir desde ahí con el teclado. */
export const irA = (seccion?: string) =>
  // En el siguiente cuadro: si el enlace estaba en un diálogo, primero termina de cerrarse.
  requestAnimationFrame(() => {
    const destino = seccion ? document.getElementById(seccion) : null
    lenis?.scrollTo(destino ?? 0, { duration: 1.15, force: true })
    if (!destino) return
    destino.tabIndex = -1
    destino.focus({ preventScroll: true })
  })

/** Una sola instancia para toda la página, con el reloj de GSAP. Lenis ya respeta el movimiento reducido. */
export function ScrollSuave() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger)
    // En celulares, la barra del navegador cambia el alto al bajar: no hay que recalcular todo por eso.
    ScrollTrigger.config({ ignoreMobileResize: true })
    const instancia = new Lenis({ lerp: 0.12 })
    const avanzar = (segundos: number) => instancia.raf(segundos * 1000)
    instancia.on('scroll', ScrollTrigger.update)
    gsap.ticker.add(avanzar)
    gsap.ticker.lagSmoothing(0)
    lenis = instancia
    return () => {
      lenis = null
      gsap.ticker.remove(avanzar)
      instancia.destroy()
    }
  }, [])
  return null
}
