import gsap from 'gsap'
import { alCambiarPausa, hayPausa, pausar } from '../movimiento/pausa'

// En segundos del video.
const SALTA = 1.75
const DURA_EL_SALTO = 0.92
/** Si en este tiempo no terminó de armarse, la conexión no da para el video. */
const LIMITE = 9000
/** Centro y base de Mero sentado, en partes del ancho y del alto. */
const ASIENTO = { x: 0.7851, y: 0.2427 }

type Opciones = {
  movil: boolean
  /** Al volver a la página se ve encendida, sin armarse otra vez. */
  yaSeArmo: boolean
  /** Sin video hace falta la imagen de la PC armada. */
  alArmar: (conVideo: boolean) => void
}

/** Devuelve cómo detener todo. */
export function armarPc(pc: HTMLElement, { movil, yaSeArmo, alArmar }: Opciones) {
  const arma = pc.querySelector<HTMLVideoElement>('[data-parte=arma]')!
  const prende = pc.querySelector<HTMLVideoElement>('[data-parte=prende]')!
  const salto = pc.querySelector<HTMLElement>('[data-parte=salto]')!
  const mero = pc.querySelector('button')!
  const imagen = pc.querySelector('picture')!
  let estado: 'espera' | 'armando' | 'armada' = 'espera'
  let aLaVista = false
  let limite: ReturnType<typeof setTimeout> | undefined
  let luces: gsap.core.Timeline | undefined
  const salida = new AbortController()

  const arrancar = () => {
    if (hayPausa()) return terminar(false)
    if (ahorraDatos()) return quedarseQuieta()
    estado = 'armando'
    arma.muted = prende.muted = true
    arma.currentTime = 0
    limite = setTimeout(quedarseQuieta, LIMITE)
    gsap.ticker.add(seguir)
    // El navegador puede impedirlo, por ejemplo con ahorro de batería.
    arma.play().then(() => (prende.preload = 'auto'), quedarseQuieta)
  }

  /** Mero sigue el reloj del video: si el video se atrasa, él también. */
  const seguir = () => {
    const t = arma.currentTime
    // Los bordes del video se funden con el fondo: la imagen se vería detrás.
    if (t > 0) gsap.set(imagen, { autoAlpha: 0 })
    if (t > SALTA) {
      const avance = Math.min((t - SALTA) / DURA_EL_SALTO, 1)
      if (avance < 1) saltar(avance)
      else sentar()
    }
    if (arma.ended) terminar(true)
  }

  const saltar = (avance: number) => {
    const { clientWidth: ancho, clientHeight: alto } = pc
    const falta = 1 - avance
    gsap.set(salto, {
      autoAlpha: 1,
      x: (0.3 - ASIENTO.x) * ancho * falta,
      y: ((1.25 - ASIENTO.y) * falta - Math.sin(avance * Math.PI) * (0.62 - 0.28 * avance)) * alto,
      rotation: -28 * falta,
    })
  }

  const sentar = () => {
    if (mero.style.visibility) return
    gsap.set(salto, { autoAlpha: 0 })
    gsap.set(mero, { autoAlpha: 1 })
    if (estado === 'armando')
      gsap.fromTo(
        mero,
        { scaleX: 1.14, scaleY: 0.84, transformOrigin: '50% 100%' },
        { scaleX: 1, scaleY: 1, duration: 0.7, ease: 'elastic.out(1.1,.4)' },
      )
  }

  const terminar = (conVideo: boolean) => {
    if (estado === 'armada') return
    dejarDeArmar()
    if (!conVideo) {
      // Ya no se usa: así tampoco se sigue descargando.
      arma.removeAttribute('src')
      arma.load()
      gsap.set(arma, { autoAlpha: 0 })
      gsap.set(imagen, { autoAlpha: 1 })
    }
    estado = 'armada'
    sentar()
    prende.addEventListener('playing', () => encender(conVideo), {
      once: true,
      signal: salida.signal,
    })
    alArmar(conVideo)
    ajustarBucle()
  }

  /** Queda en pausa: el botón permite intentarlo de nuevo, y un toque sí autoriza el video. */
  const quedarseQuieta = () => {
    if (estado === 'armada') return
    pausar(true)
    terminar(false)
  }

  const encender = (saluda: boolean) => {
    luces = gsap.timeline()
    if (!saluda) return luces.to(prende, { opacity: 1, duration: 0.35 })
    luces
      .set(prende, { opacity: 0.75 })
      .set(prende, { opacity: 0 }, '+=.07')
      .set(prende, { opacity: 0.85 }, '+=.09')
      .set(prende, { opacity: 0.2 }, '+=.05')
      .to(prende, { opacity: 1, duration: 0.35 })
      .call(() => mero.click(), undefined, 0.55)
  }

  /** El bucle solo corre a la vista y sin pausa. */
  const ajustarBucle = () => {
    if (estado !== 'armada') return
    if (aLaVista && !hayPausa()) prende.play().catch(noAutorizado)
    else prende.pause()
  }

  /** Detenerlo antes de que empiece también falla, y eso no es un rechazo. */
  const noAutorizado = (e: DOMException) => {
    if (e.name === 'NotAllowedError') pausar(true)
  }

  const dejarDeArmar = () => {
    clearTimeout(limite)
    gsap.ticker.remove(seguir)
  }

  const vigia = new IntersectionObserver((cambios) => {
    aLaVista = cambios.at(-1)!.isIntersecting
    if (aLaVista && estado === 'espera') {
      if (yaSeArmo) terminar(false)
      else arrancar()
    }
    ajustarBucle()
  })
  vigia.observe(pc)
  const dejarDeEscuchar = alCambiarPausa(() => {
    if (estado === 'armando' && hayPausa()) terminar(false)
    else ajustarBucle()
  })
  const soltarMouse = movil ? undefined : seguirElMouse(pc)

  return () => {
    estado = 'armada'
    aLaVista = false
    dejarDeArmar()
    salida.abort()
    vigia.disconnect()
    dejarDeEscuchar()
    soltarMouse?.()
    arma.pause()
    prende.pause()
    luces?.kill()
    gsap.killTweensOf([mero, salto, prende, arma, imagen])
    gsap.set([mero, salto, prende, arma, imagen], { clearProps: 'all' })
  }
}

/** Un paralaje leve. */
function seguirElMouse(pc: HTMLElement) {
  const seccion = pc.parentElement!
  const x = gsap.quickTo(pc, 'x', { duration: 1, ease: 'power3' })
  const y = gsap.quickTo(pc, 'y', { duration: 1, ease: 'power3' })
  gsap.set(pc, { scale: 1.03, transformOrigin: '70% 60%' })
  const mover = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    x((e.clientX / innerWidth - 0.5) * -16)
    y((e.clientY / innerHeight - 0.5) * -10)
  }
  seccion.addEventListener('pointermove', mover)
  return () => seccion.removeEventListener('pointermove', mover)
}

/** No todos los navegadores lo informan. */
const ahorraDatos = () =>
  (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true
