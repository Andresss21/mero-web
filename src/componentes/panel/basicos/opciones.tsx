'use client'
import { useId } from 'react'
import css from './opciones.module.css'

/** Una sola de pocas opciones, todas a la vista. */
export function Opciones<V extends string>(p: {
  titulo: string
  opciones: { valor: V; nombre: string }[]
  valor: V
  alCambiar: (valor: V) => void
}) {
  const grupo = useId()
  return (
    <fieldset className={css.opciones}>
      <legend className={css.titulo}>{p.titulo}</legend>
      <div className={css.fichas}>
        {p.opciones.map(({ valor, nombre }) => (
          <label key={valor} className={css.ficha}>
            <input
              type="radio"
              name={grupo}
              checked={valor === p.valor}
              onChange={() => p.alCambiar(valor)}
            />
            {nombre}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
