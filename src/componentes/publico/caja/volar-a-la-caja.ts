import gsap from 'gsap'

/** Una copia de la foto cae en el botón «Tu caja». Es solo un gesto: no espera ni bloquea nada. */
export function volarALaCaja(foto: HTMLElement | null | undefined) {
  const caja = document.querySelector('[data-caja]')
  if (!foto || !caja || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const desde = foto.getBoundingClientRect()
  const hasta = caja.getBoundingClientRect()
  if (desde.bottom < 0 || desde.top > innerHeight) return
  const { offsetWidth: ancho, offsetHeight: alto } = foto
  const centrar = (r: DOMRect) => ({
    x: r.left + r.width / 2 - ancho / 2,
    y: r.top + r.height / 2 - alto / 2,
  })
  const copia = foto.cloneNode() as HTMLImageElement
  copia.alt = ''
  copia.removeAttribute('class')
  copia.style.cssText = `position:fixed;inset:0 auto auto 0;z-index:60;width:${ancho}px;height:${alto}px;object-fit:contain;pointer-events:none`
  document.body.append(copia)
  const inicio = centrar(desde)
  const fin = centrar(hasta)
  const duration = 0.85
  gsap
    .timeline({
      onComplete: () => {
        copia.remove()
        gsap.fromTo(
          caja,
          { scale: 1.22 },
          { scale: 1, duration: 0.7, ease: 'elastic.out(1.2,.35)', clearProps: 'transform' },
        )
      },
    })
    .set(copia, inicio)
    .to(copia, { x: fin.x, duration, ease: 'power1.in' }, 0)
    .to(copia, { y: fin.y, duration, ease: 'back.in(1.5)' }, 0)
    .to(copia, { scale: 0.05, rotation: 200, duration, ease: 'power2.in' }, 0)
  gsap.fromTo(
    foto,
    { scale: 0.4, autoAlpha: 0 },
    {
      scale: 1,
      autoAlpha: 1,
      duration: 0.7,
      delay: 0.55,
      ease: 'back.out(1.7)',
      clearProps: 'transform,opacity,visibility',
      overwrite: true,
    },
  )
}
