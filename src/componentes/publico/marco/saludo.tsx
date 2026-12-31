'use client'
import gsap from 'gsap'
import { useEffect, useRef, useState } from 'react'
import { Mero } from '../comunes/mero'
import css from './pie.module.css'

/** Mero sentado sobre el logo. Saluda al tocarlo o al pasar el mouse. */
export function Saludo() {
  const dibujo = useRef<HTMLSpanElement>(null)
  const [saluda, setSaluda] = useState(false)
  useEffect(() => {
    if (!saluda) return
    const rebote = matchMedia('(prefers-reduced-motion: reduce)').matches
      ? null
      : gsap.fromTo(
          dibujo.current,
          { scaleX: 1.1, scaleY: 0.86 },
          { scaleX: 1, scaleY: 1, duration: 0.7, ease: 'elastic.out(1.1,.4)', transformOrigin: '50% 100%' },
        )
    const fin = setTimeout(() => setSaluda(false), 1800)
    return () => {
      clearTimeout(fin)
      rebote?.revert()
    }
  }, [saluda])
  const saludar = () => setSaluda(true)
  return (
    <button
      type="button"
      className={css.saludo}
      aria-label="Saludar a Mero"
      onClick={saludar}
      onPointerEnter={saludar}
    >
      <span ref={dibujo} data-saluda={saluda}>
        <Mero pose="sentado" />
        <Mero pose="hola" />
      </span>
    </button>
  )
}
