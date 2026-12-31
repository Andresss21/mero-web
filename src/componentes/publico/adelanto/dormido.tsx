'use client'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useRef } from 'react'
import { Mero } from '../comunes/mero'
import { useUnRato } from '../comunes/use-un-rato'
import { alCambiarPausa, hayPausa } from '../movimiento/pausa'
import { useAnimacion } from '../movimiento/use-animacion'
import css from './adelanto.module.css'

/** Mero dormido dentro del cero. Respira, y se despierta un rato al tocarlo o al pasar el mouse. */
export function Dormido() {
  const ref = useRef<HTMLButtonElement>(null)
  const [despierto, despertar] = useUnRato(2200)
  useAnimacion(ref, ({ quieto }) => {
    if (quieto) return
    const respirar = gsap.fromTo(
      ref.current!.firstElementChild,
      { yPercent: 8 },
      { yPercent: 12, duration: 1.9, yoyo: true, repeat: -1, ease: 'sine.inOut', paused: true },
    )
    const ponerAlDia = (vista: ScrollTrigger) => respirar.paused(!vista.isActive || hayPausa())
    const vista = ScrollTrigger.create({ trigger: ref.current, onToggle: ponerAlDia, onRefresh: ponerAlDia })
    return alCambiarPausa(() => ponerAlDia(vista))
  })
  return (
    <button
      type="button"
      className={css.dormido}
      aria-label="Despertar a Mero"
      data-despierto={despierto}
      onClick={despertar}
      onPointerEnter={despertar}
      ref={ref}
    >
      <span>
        <Mero pose="c_sueno" />
        <Mero pose="c_emocion" />
      </span>
    </button>
  )
}
