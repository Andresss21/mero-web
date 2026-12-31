'use client'
import gsap from 'gsap'
import { useRef } from 'react'
import { useAnimacion } from '../movimiento/use-animacion'
import css from './adelanto.module.css'
import { Dormido } from './dormido'

export function Adelanto() {
  const ref = useRef<HTMLElement>(null)
  useAnimacion(ref, ({ quieto }) => {
    if (quieto) return
    const [globos, titulo] = ref.current!.querySelectorAll('[data-parte=globos], h2')
    gsap.fromTo(
      globos!,
      { y: 90, rotation: -5 },
      {
        y: -30,
        rotation: 2,
        ease: 'none',
        scrollTrigger: { trigger: ref.current, start: 'top bottom', end: 'bottom top', scrub: 0.8 },
      },
    )
    gsap.fromTo(
      titulo!,
      { fontStretch: '150%' },
      {
        fontStretch: '80%',
        ease: 'none',
        scrollTrigger: { trigger: ref.current, start: 'top 80%', end: 'center 40%', scrub: 0.6 },
      },
    )
  })
  return (
    <section className={css.adelanto} aria-label="Cero dólares de adelanto" ref={ref}>
      <div className={css.globos} data-parte="globos">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/publico/adelanto/cero.webp" width={1600} height={1000} alt="Cero dólares" loading="lazy" />
        <Dormido />
      </div>
      <div className={css.texto}>
        <h2>de adelanto</h2>
        <p>Nada de «depositá la mitad». Pedís, se trae, la revisás, y hasta entonces sacás la billetera.</p>
      </div>
      <div className={css.razones}>
        <div>
          <h3>No hay local, y se nota en el precio</h3>
          <p>
            Mero no alquila tienda ni llena una bodega. La atención es por WhatsApp y la entrega, cara a cara.
          </p>
        </div>
        <div>
          <h3>Se escoge a mano</h3>
          <p>
            El distribuidor tiene de todo. Aquí ves lo que vale la pena. Si querés otra cosa, también se
            consigue.
          </p>
        </div>
      </div>
    </section>
  )
}
