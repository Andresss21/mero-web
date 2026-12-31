import type { ReactNode } from 'react'
import css from './pantalla.module.css'

/** Una sección del panel: encabezado fijo y contenido. */
export const Pantalla = ({ titulo, children }: { titulo: string; children: ReactNode }) => (
  <div className={css.pantalla}>
    <header className={css.encabezado}>
      <h1>{titulo}</h1>
    </header>
    <div className={css.contenido}>{children}</div>
  </div>
)
