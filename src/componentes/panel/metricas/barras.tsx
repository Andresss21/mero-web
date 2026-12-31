import css from './barras.module.css'

type Fila = { nombre: string; cantidad: number }

/** Una lista con su cantidad al lado; la barra solo ayuda a comparar. Con `verticales`, en columnas. */
export function Barras({ filas, verticales }: { filas: Fila[]; verticales?: true }) {
  const mayor = Math.max(1, ...filas.map((f) => f.cantidad))
  return (
    <ul className={verticales ? css.columnas : css.filas}>
      {filas.map((f) => (
        <li key={f.nombre} style={{ '--parte': `${(f.cantidad / mayor) * 100}%` } as React.CSSProperties}>
          <span>{f.nombre}</span>
          <span className={css.riel}>
            <span className={css.barra} />
          </span>
          <strong>{f.cantidad}</strong>
        </li>
      ))}
    </ul>
  )
}
