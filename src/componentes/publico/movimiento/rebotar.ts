import gsap from 'gsap'

/** Se aplasta y recupera su forma. Devuelve cómo deshacerlo. */
export function rebotar(dibujo: HTMLElement) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const rebote = gsap.fromTo(
    dibujo,
    { scaleX: 1.1, scaleY: 0.86 },
    { scaleX: 1, scaleY: 1, duration: 0.7, ease: 'elastic.out(1.1,.4)', transformOrigin: '50% 100%' },
  )
  return () => {
    rebote.revert()
  }
}
