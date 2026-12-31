import gsap from 'gsap'
import type { Body } from 'matter-js'
import { crearMundo } from './mundo'

/** Las piezas caen en la caja al verla, y cada una nueva al agregarse. React decide cuáles hay. */
export function moverCaja(caja: HTMLElement) {
  const monton = caja.querySelector<HTMLElement>('[data-parte=monton]')!
  const mero = caja.querySelector('[data-parte=mero] img')!
  const sacudir = caja.querySelector('button')!
  const cuerpos = new Map<HTMLImageElement, Body | null>()
  let mundo: ReturnType<typeof crearMundo> | undefined
  let aLaVista = false
  let vigente = true

  // Desde aquí las piezas esperan fuera de la caja.
  monton.dataset.fisica = ''
  gsap.set(mero, { y: 0, yPercent: 34 })

  const saludar = () => {
    gsap.killTweensOf(mero)
    gsap
      .timeline()
      .to(mero, { yPercent: -18, duration: 0.35, ease: 'back.out(2.2)' })
      .to(mero, { yPercent: 0, duration: 0.6, ease: 'power2.inOut' }, '+=.7')
  }

  const soltar = async (foto: HTMLImageElement, turno: number) => {
    // `null`: ya le toca caer, pero todavía no tiene cuerpo.
    cuerpos.set(foto, null)
    await Promise.allSettled([foto.decode(), new Promise((r) => setTimeout(r, turno * 260))])
    if (!vigente || !foto.isConnected) return
    cuerpos.set(foto, mundo!.soltar(foto.offsetWidth, foto.offsetHeight))
    saludar()
  }

  const ponerAlDia = () => {
    for (const [foto, cuerpo] of cuerpos)
      if (!foto.isConnected) {
        if (cuerpo) mundo!.quitar(cuerpo)
        cuerpos.delete(foto)
      }
    if (!mundo || !aLaVista) return
    const nuevas = [...monton.querySelectorAll('img')].filter((foto) => !cuerpos.has(foto))
    nuevas.forEach((foto, turno) => void soltar(foto, turno))
  }
  const cambios = new MutationObserver(ponerAlDia)
  cambios.observe(monton, { childList: true })

  const cargar = async () => {
    try {
      const { default: matter } = await import('matter-js')
      if (!vigente) return
      mundo = crearMundo(matter, caja.clientWidth, caja.clientHeight)
      tamano.observe(caja)
      ponerAlDia()
    } catch {
      // Sin la física, las piezas quedan acomodadas.
      delete monton.dataset.fisica
    }
  }
  const tamano = new ResizeObserver(() => {
    // Mide 0 cuando Next.js oculta la página.
    if (caja.clientWidth) mundo?.medir(caja.clientWidth, caja.clientHeight)
  })
  const cerca = new IntersectionObserver(
    ([entrada]) => {
      if (!entrada!.isIntersecting) return
      cerca.disconnect()
      void cargar()
    },
    { rootMargin: '700px' },
  )
  cerca.observe(caja)
  const vista = new IntersectionObserver(
    (entradas) => {
      aLaVista = entradas.at(-1)!.isIntersecting
      ponerAlDia()
    },
    { threshold: 0.35 },
  )
  vista.observe(caja)

  const cuadro = (_: number, ms: number) => {
    if (!aLaVista || !mundo) return
    const parte = mundo.avanzar(ms)
    for (const [foto, c] of cuerpos) {
      if (!c) continue
      // `anglePrev` y `positionPrev` son los del paso anterior.
      const {
        position: p,
        positionPrev: antes,
        angle,
        anglePrev,
      } = c as Body & {
        positionPrev: Matter.Vector
        anglePrev: number
      }
      const x = gsap.utils.interpolate(antes.x, p.x, parte) - foto.offsetWidth / 2
      const y = gsap.utils.interpolate(antes.y, p.y, parte) - foto.offsetHeight / 2
      foto.style.transform = `translate(${x}px,${y}px) rotate(${gsap.utils.interpolate(anglePrev, angle, parte)}rad)`
      foto.style.visibility = 'visible'
    }
  }
  gsap.ticker.add(cuadro)

  const alSacudir = () => {
    mundo?.sacudir()
    gsap.fromTo(caja, { rotation: -1.6 }, { rotation: 0, duration: 0.9, ease: 'elastic.out(1.4,.25)' })
    saludar()
  }
  sacudir.addEventListener('click', alSacudir)

  return () => {
    vigente = false
    gsap.ticker.remove(cuadro)
    for (const observador of [cambios, cerca, vista, tamano]) observador.disconnect()
    sacudir.removeEventListener('click', alSacudir)
    gsap.killTweensOf([mero, caja])
    gsap.set([mero, caja], { clearProps: 'transform' })
    delete monton.dataset.fisica
    for (const foto of cuerpos.keys()) foto.style.transform = foto.style.visibility = ''
  }
}
