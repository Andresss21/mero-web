'use client'
import { useId } from 'react'
import css from './opciones.module.css'

/** Una sola de pocas opciones, todas a la vista. */
export function Opciones<V extends string>(p: {
  titulo: string
  /** Con `fondo`, se ve ese color en vez del nombre. */
  opciones: { valor: V; nombre: string; fondo?: string }[]
  valor: V
  alCambiar: (valor: V) => void
}) {
  const grupo = useId()
  return (
    <fieldset className={css.opciones}>
      <legend className={css.titulo}>{p.titulo}</legend>
      <div className={css.fichas}>
        {p.opciones.map(({ valor, nombre, fondo }) => (
          <label
            key={valor}
            className={fondo ? css.color : css.ficha}
            style={{ background: fondo }}
            title={fondo && nombre}
          >
            <input
              type="radio"
              aria-label={fondo && nombre}
              name={grupo}
              checked={valor === p.valor}
              onChange={() => p.alCambiar(valor)}
            />
            {!fondo && nombre}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
