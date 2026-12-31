'use client'
import { useId } from 'react'
import css from './interruptor.module.css'
import { Mensaje } from './mensaje'

export function Interruptor(p: {
  etiqueta: string
  nota?: string
  activo: boolean
  ocupado?: boolean
  alCambiar: (activo: boolean) => void
}) {
  const id = useId()
  return (
    <div className={css.fila}>
      <div>
        <p id={id} className={css.etiqueta}>
          {p.etiqueta}
        </p>
        {p.nota && (
          <div id={`${id}-nota`}>
            <Mensaje tono="nota">{p.nota}</Mensaje>
          </div>
        )}
      </div>
      <button
        type="button"
        role="switch"
        className={css.interruptor}
        aria-labelledby={id}
        aria-describedby={p.nota && `${id}-nota`}
        aria-checked={p.activo}
        aria-disabled={p.ocupado || undefined}
        onClick={() => !p.ocupado && p.alCambiar(!p.activo)}
      />
    </div>
  )
}
