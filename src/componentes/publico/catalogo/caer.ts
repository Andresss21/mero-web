import gsap from 'gsap'
import type { Caida } from './escenas'

const ENTRE_PIEZAS = 0.17
const LUGAR = { xPercent: 0, yPercent: 0, x: 0, y: 0, rotation: 0, scale: 1 }

/**
 * Las piezas entran, la mesa rebota con cada golpe y al final todo se enciende. Devuelve la animación
 * detenida, con las piezas ocultas.
 */
export function caer(panel: HTMLElement, caidas: Caida[]) {
  const una = (parte: string) => panel.querySelector<HTMLElement>(`[data-parte=${parte}]`)
  const capas = una('capas')!
  const base = una('base')
  const final = una('final')
  const piezas = [...panel.querySelectorAll<HTMLElement>('[data-parte=pieza]')]
  const debajo = base ? [base, ...piezas] : piezas

  // La imagen puede ser menor que el panel: hay que salir también de lo que sobra.
  const sobraArriba = () => -Math.max(0, capas.parentElement!.offsetTop)
  const sobraAlLado = () => Math.max(0, (panel.offsetWidth - capas.offsetWidth) / 2)

  const t = gsap.timeline({ paused: true })
  // Dentro de la línea de tiempo, para que al repetirla también empiece apagada.
  t.set(piezas, { autoAlpha: 0, immediateRender: true }, 0)
  if (base) t.set(base, { autoAlpha: 1, immediateRender: true }, 0)
  if (final) t.set(final, { autoAlpha: 0, immediateRender: true }, 0)
  piezas.forEach((pieza, i) => {
    const { x = 0, y = 0, giro, escala = 1 } = caidas[i]!
    const inicio = i * ENTRE_PIEZAS
    const lejos = {
      xPercent: x,
      yPercent: y,
      x: x ? sobraAlLado : 0,
      y: y ? sobraArriba : 0,
      rotation: giro,
      scale: escala,
    }
    // Espera oculta: el panel puede cambiar de forma antes de que caiga.
    t.set(pieza, { autoAlpha: 1 }, inicio).fromTo(
      pieza,
      lejos,
      { ...LUGAR, duration: y ? 0.6 : 0.7, ease: y ? 'power3.in' : 'power3.out' },
      inicio,
    )
    if (y)
      t.fromTo(
        capas,
        { y: 9 },
        { y: 0, duration: 0.45, ease: 'elastic.out(1.2,.3)', immediateRender: false },
        inicio + 0.6,
      )
  })
  if (final) {
    const z = t.duration() - 0.15
    t.set(final, { autoAlpha: 0.9 }, z)
      .set(final, { autoAlpha: 0.1 }, z + 0.08)
      .set(final, { autoAlpha: 1 }, z + 0.17)
      .set(final, { autoAlpha: 0.4 }, z + 0.23)
      .to(final, { autoAlpha: 1, duration: 0.25 }, z + 0.28)
      .set(debajo, { autoAlpha: 0 })
  }
  return t
}
