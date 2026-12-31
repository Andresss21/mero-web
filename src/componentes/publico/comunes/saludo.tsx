'use client'
import gsap from 'gsap'
import { useEffect, useRef } from 'react'
import { Mero } from './mero'
import css from './saludo.module.css'
import { useUnRato } from './use-un-rato'

/** Mero sentado. Saluda al tocarlo o al pasar el mouse. `className` lo ubica. */
export function Saludo({ className }: { className: string | undefined }) {
  const dibujo = useRef<HTMLSpanElement>(null)
  const [saluda, saludar] = useUnRato(1800)
  useEffect(() => {
    if (!saluda || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const rebote = gsap.fromTo(
      dibujo.current,
      { scaleX: 1.1, scaleY: 0.86 },
      { scaleX: 1, scaleY: 1, duration: 0.7, ease: 'elastic.out(1.1,.4)', transformOrigin: '50% 100%' },
    )
    return () => {
      rebote.revert()
    }
  }, [saluda])
  return (
    <button
      type="button"
      className={`${css.saludo} ${className}`}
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
