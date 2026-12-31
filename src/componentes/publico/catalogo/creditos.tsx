import type { ProductoPublico } from '@/compartido/tipos/catalogo'
import css from './creditos.module.css'

export function Creditos({ productos }: { productos: ProductoPublico[] }) {
  const conCredito = productos.flatMap((p) =>
    p.fotos.flatMap((f) => (f.credito ? [{ id: p.id, nombre: p.nombre, ...f.credito }] : [])),
  )
  if (!conCredito.length) return null
  return (
    <details className={css.creditos}>
      <summary>Créditos de las fotos</summary>
      <ul>
        {conCredito.map(({ id, nombre, texto, url }) => (
          <li key={id}>
            {nombre}:{' '}
            {url ? (
              <a href={url} target="_blank" rel="noopener">
                {texto}
              </a>
            ) : (
              texto
            )}
          </li>
        ))}
      </ul>
    </details>
  )
}
