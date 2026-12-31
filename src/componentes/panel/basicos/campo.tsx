'use client'
import { createContext, use, useId, type ComponentProps, type ReactNode } from 'react'
import css from './campo.module.css'

type Control = { id: string; 'aria-describedby'?: string; 'aria-invalid'?: true }
const Contexto = createContext<Control | undefined>(undefined)

/** Une la etiqueta, la ayuda y el error con el control que lleva dentro. */
export function Campo(p: { etiqueta: string; ayuda?: string; error?: string; children: ReactNode }) {
  const id = useId()
  const nota = `${id}-nota`
  return (
    <div className={css.campo}>
      <label className={css.etiqueta} htmlFor={id}>
        {p.etiqueta}
      </label>
      <Contexto
        value={{
          id,
          'aria-describedby': p.ayuda || p.error ? nota : undefined,
          'aria-invalid': p.error ? true : undefined,
        }}
      >
        {p.children}
      </Contexto>
      {(p.ayuda || p.error) && (
        <p id={nota} className={p.error ? css.error : css.ayuda}>
          {p.error ?? p.ayuda}
        </p>
      )}
    </div>
  )
}

/** Varios renglones. */
export const TextoLargo = (p: Omit<ComponentProps<'textarea'>, 'className'>) => (
  <textarea {...use(Contexto)} {...p} className={`${css.texto} ${css.largo}`} />
)

/** Lista de opciones del navegador. */
export const Desplegable = (p: Omit<ComponentProps<'select'>, 'className'>) => (
  <select {...use(Contexto)} {...p} className={css.texto} />
)

export const Deslizador = (p: Omit<ComponentProps<'input'>, 'className' | 'type'>) => (
  <input {...use(Contexto)} {...p} type="range" className={css.deslizador} />
)

export const Texto = (p: Omit<ComponentProps<'input'>, 'className'>) => (
  <input {...use(Contexto)} {...p} className={css.texto} />
)
