'use client'
import { useEffect, useRef } from 'react'
import { rebotar } from '../movimiento/rebotar'
import { Mero } from './mero'
import css from './saludo.module.css'
import { useUnRato } from './use-un-rato'

/** Mero sentado. Saluda al tocarlo o al pasar el mouse. `className` lo ubica. */
export function Saludo({ className }: { className: string | undefined }) {
  const dibujo = useRef<HTMLSpanElement>(null)
  const [saluda, saludar] = useUnRato(1800)
  useEffect(() => {
    if (saluda) return rebotar(dibujo.current!)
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
