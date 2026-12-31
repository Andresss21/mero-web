'use client'
import gsap from 'gsap'
import { useRef } from 'react'
import { telefonoVisible } from '@/compartido/funciones/whatsapp'
import boton from '../comunes/boton.module.css'
import { EnlaceWhatsapp } from '../comunes/enlace-whatsapp'
import { Saludo } from '../comunes/saludo'
import { deContacto } from '../mensajes/mensajes'
import { useAnimacion } from '../movimiento/use-animacion'
import css from './pie.module.css'

export function Pie({ anio }: { anio: string }) {
  const ref = useRef<HTMLElement>(null)
  useAnimacion(ref, ({ quieto }) => {
    if (quieto) return
    gsap.fromTo(
      'h2',
      { fontStretch: '60%' },
      {
        fontStretch: '104%',
        ease: 'none',
        scrollTrigger: { trigger: ref.current, start: 'top 90%', end: 'top 10%', scrub: 0.6 },
      },
    )
    // Mero y el logo suben juntos: cada porcentaje es del alto de su propia imagen.
    const firma = { trigger: '[data-firma]', start: 'top bottom', end: 'bottom bottom', scrub: 0.6 }
    gsap.from('[data-firma] > img', { yPercent: 16, ease: 'none', scrollTrigger: firma })
    gsap.from('[data-firma] > button', { yPercent: 28, ease: 'none', scrollTrigger: firma })
  })

  return (
    <footer className={css.pie} id="contacto" ref={ref}>
      <div className={css.contacto}>
        <h2>
          ¿Qué estás
          <br />
          buscando?
        </h2>
        <div>
          <p>Sin formularios. Te contesta una persona, de lunes a sábado, de 9 a 6.</p>
          <EnlaceWhatsapp
            className={`${boton.boton} ${boton.claro}`}
            mensaje={deContacto}
            registro={{ via: 'contacto' }}
          >
            Escribir al {telefonoVisible()}
          </EnlaceWhatsapp>
        </div>
      </div>
      <div className={css.firma} data-firma>
        <Saludo className={css.saludo} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/publico/pie/logo.webp" alt="" width={2000} height={900} loading="lazy" />
      </div>
      <div className={css.legal}>
        <span>© {anio} Mero. San Salvador, El Salvador</span>
        <span>Instagram @mero.sv</span>
        <span>Facebook Mero PC</span>
        <span>Imágenes con fines ilustrativos</span>
      </div>
    </footer>
  )
}
