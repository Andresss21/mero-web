import type { ReactNode } from 'react'
import css from './pantalla.module.css'

/** Una sección del panel: encabezado fijo, contenido y, si guarda algo, su `BarraDeAccion` en `pie`. */
export const Pantalla = (p: { titulo: string; children: ReactNode; pie?: ReactNode }) => (
  <div className={css.pantalla}>
    <header className={css.encabezado}>
      <h1>{p.titulo}</h1>
    </header>
    <div className={css.contenido}>{p.children}</div>
    {p.pie}
  </div>
)

/** Fija abajo, encima de la navegación: qué se va a hacer y los botones. */
export const BarraDeAccion = (p: { texto: ReactNode; nota?: ReactNode; children: ReactNode }) => (
  <div className={css.barra}>
    <div>
      <p className={css.resumen} role="status">
        {p.texto}
      </p>
      {p.nota}
    </div>
    <div className={css.botones}>{p.children}</div>
  </div>
)
