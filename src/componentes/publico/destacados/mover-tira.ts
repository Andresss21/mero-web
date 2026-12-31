import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { aparecer } from '../movimiento/aparecer'
import { saltarA } from '../movimiento/scroll-suave'
import { seguirFoco } from '../movimiento/seguir-foco'

/** El scroll de la página mueve la tira de lado. Las condiciones son las mismas de `tira.module.css`. */
export function moverTira(seccion: HTMLElement, { quieto, movil }: { quieto: boolean; movil: boolean }) {
  // El navegador no adelanta las fotos que quedan a un lado: se piden al empezar a bajar.
  ScrollTrigger.create({
    trigger: seccion,
    start: 'top 95%',
    once: true,
    onEnter: () => seccion.querySelectorAll('img').forEach((i) => (i.loading = 'eager')),
  })
  // Se desliza: la mueve el navegador.
  if (quieto) return seguirFoco(seccion)
  const productos = [...seccion.querySelectorAll('article')]
  if (!productos.length) return
  aparecer(seccion.querySelector('h2')!)
  if (movil) return seguirFoco(seccion)

  const tira = seccion.querySelector<HTMLElement>('[data-parte=tira]')!
  const recorrido = () => tira.offsetWidth - innerWidth
  const enTira = { trigger: seccion, start: 'top top', end: () => `+=${recorrido()}` }
  const avance = gsap.to(tira, {
    x: () => -recorrido(),
    ease: 'none',
    scrollTrigger: { ...enTira, scrub: 0.5, invalidateOnRefresh: true },
  })
  const inclinar = productos.map((producto) => {
    const foto = producto.querySelector('[data-pieza=foto]')
    const alCruzar = { trigger: producto, containerAnimation: avance, start: 'left right', end: 'right left' }
    gsap.fromTo(
      foto,
      { xPercent: 9 },
      { xPercent: -9, ease: 'none', scrollTrigger: { ...alCruzar, scrub: true } },
    )
    gsap.fromTo(
      producto.querySelector('[data-pieza=precio]'),
      { fontStretch: '116%' },
      { fontStretch: '72%', ease: 'none', scrollTrigger: { ...alCruzar, scrub: true } },
    )
    return gsap.quickTo(foto, 'skewX', { duration: 0.5, ease: 'power3' })
  })
  const enderezar = gsap.delayedCall(0.12, () => inclinar.forEach((f) => f(0)))
  // Va al final: si la página se recarga a media tira, se llama al crearlo.
  ScrollTrigger.create({
    ...enTira,
    onUpdate: (s) => {
      const grados = gsap.utils.clamp(-7, 7, s.getVelocity() / -420)
      inclinar.forEach((f) => f(grados))
      enderezar.restart(true)
    },
  })

  /** Con el teclado, la tira avanza hasta lo que recibe el foco. */
  const avanzarAlFoco = ({ target }: FocusEvent) => {
    const panel = (target as HTMLElement).closest<HTMLElement>('[data-parte=tira] > *')
    if (!panel || !(target as HTMLElement).matches(':focus-visible')) return
    // En el siguiente cuadro, cuando el navegador ya bajó o subió hasta la sección.
    requestAnimationFrame(() => {
      const inicio = seccion.getBoundingClientRect().top + scrollY
      const actual = gsap.utils.clamp(0, recorrido(), scrollY - inicio)
      const izquierda = panel.offsetLeft
      if (izquierda < actual || izquierda + panel.offsetWidth > actual + innerWidth)
        saltarA(inicio + Math.min(izquierda, recorrido()))
    })
  }
  seccion.addEventListener('focusin', avanzarAlFoco)
  return () => seccion.removeEventListener('focusin', avanzarAlFoco)
}
