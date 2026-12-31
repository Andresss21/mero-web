import gsap from 'gsap'
import { enBucle } from '../movimiento/en-bucle'

// Las posiciones van en partes del ancho del mapa, desde su centro.
const ENTRADA = -0.62
const PARADAS = [-0.287, 0.075, 0.42]
const SALIDA = 0.66
/** Grados que gira una rueda al recorrer el mapa: su contorno es 2π × 0.36 / 30 del ancho. */
const GIRO = 360 / ((2 * Math.PI * 0.36) / 30)

/** El camión recorre el mapa y se detiene en cada parada. Donde el mapa no cabe, la vista lo sigue. */
export function moverCamion(seccion: HTMLElement) {
  const parte = (nombre: string) => seccion.querySelectorAll<HTMLElement>(`[data-parte=${nombre}]`)
  const mapa = parte('mapa')[0]!
  const camion = parte('camion')[0]!
  const ruedas = parte('rueda')
  const paradas = seccion.querySelectorAll('li')
  const viaje = { x: ENTRADA }

  const dibujar = () => {
    const ancho = mapa.offsetWidth
    const visible = mapa.parentElement!.clientWidth
    gsap.set(camion, { xPercent: viaje.x * 100, x: 0 })
    gsap.set(ruedas, { rotation: viaje.x * GIRO })
    gsap.set(mapa, { x: gsap.utils.clamp(visible - ancho, 0, visible / 2 - (viaje.x + 0.5) * ancho) })
  }
  const marcar = (activa: number) =>
    paradas.forEach((p, i) => {
      p.dataset.activa = String(i === activa)
    })

  const recorrido = gsap.timeline({ repeat: -1, paused: true, onUpdate: dibujar })
  PARADAS.forEach((x, i) => {
    recorrido
      .to(viaje, { x, duration: i ? 2.5 : 2, ease: i ? 'power2.inOut' : 'power2.out' })
      .call(marcar, [i], i ? '>-.5' : '>-.7')
      .fromTo(camion, { y: 0 }, { y: -7, duration: 0.12, yoyo: true, repeat: 5, ease: 'sine.inOut' }, '>-.1')
      .addLabel(`parada-${i}`)
      .to({}, { duration: 1.7 })
  })
  recorrido.to(viaje, { x: SALIDA, duration: 1.5, ease: 'power2.in' })
  marcar(0)
  dibujar()

  const dejarDeEscuchar = enBucle(recorrido, mapa, () => {
    // En pausa siempre se ve el camión: si estaba fuera del mapa, queda en la última parada.
    if (Math.abs(viaje.x) < 0.45) return
    recorrido.seek('parada-2')
    marcar(2)
    dibujar()
  })
  const tamano = new ResizeObserver(dibujar)
  tamano.observe(mapa.parentElement!)
  return () => {
    dejarDeEscuchar()
    tamano.disconnect()
    gsap.set([mapa, camion, ...ruedas], { clearProps: 'transform' })
    paradas.forEach((p) => delete p.dataset.activa)
  }
}
