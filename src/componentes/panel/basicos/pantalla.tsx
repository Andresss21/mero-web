import type { ReactNode } from 'react'
import css from './pantalla.module.css'

/** Una sección del panel: encabezado fijo, contenido y, si guarda algo, su `BarraDeAccion` en `pie`. */
export const Pantalla = (p: {
  titulo: string
  /** Antes del título. */
  volver?: ReactNode
  /** Junto al título: pasos o acciones. */
  acciones?: ReactNode
  /** Dos mitades de borde a borde. En pantallas angostas, una debajo de la otra. */
  lado?: ReactNode
  /** El contenido pone sus propios márgenes: para franjas de color. */
  deOrillaAOrilla?: true
  children: ReactNode
  pie?: ReactNode
}) => (
  <div className={css.pantalla}>
    <header className={css.encabezado}>
      {p.volver}
      <h1>{p.titulo}</h1>
      {p.acciones}
    </header>
    {p.lado ? (
      <div className={css.mitades}>
        <div className={css.mitad}>{p.children}</div>
        <aside className={css.lado}>{p.lado}</aside>
      </div>
    ) : p.deOrillaAOrilla ? (
      p.children
    ) : (
      <div className={css.contenido}>{p.children}</div>
    )}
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
