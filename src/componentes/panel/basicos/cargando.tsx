import css from './cargando.module.css'

export const Cargando = () => (
  <div className={css.cargando} role="img" aria-label="Cargando">
    {[1, 2, 3, 4].map((n) => (
      <div key={n} className={css.bloque} />
    ))}
  </div>
)
