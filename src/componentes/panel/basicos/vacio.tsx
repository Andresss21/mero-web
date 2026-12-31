import type { ReactNode } from 'react'
import css from './vacio.module.css'

/** Cuando no hay nada que mostrar: qué pasa y, en `children`, qué se puede hacer. */
export const Vacio = (p: { titulo: string; texto?: string; children?: ReactNode }) => (
  <div className={css.vacio}>
    <h1>{p.titulo}</h1>
    {p.texto && <p>{p.texto}</p>}
    {p.children}
  </div>
)
