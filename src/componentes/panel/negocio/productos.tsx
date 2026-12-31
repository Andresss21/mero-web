import type { ReactNode } from 'react'
import type { ProductoDelPanel } from '@/compartido/tipos/panel'
import { Icono } from '../basicos/icono'
import { EnlaceDelPanel } from '../marco/enlace-del-panel'
import css from './productos.module.css'

type Detalles = {
  detalle?: string
  etiqueta?: string
  /** Solo si se puede escoger. El color acompaña a la marca y a la etiqueta: nunca es la única señal. */
  escogido?: 'rosa' | 'azul' | false
  /** Sin esto, la fila solo informa. */
  alEscoger?: () => void
  /** En vez de escoger, abre otra pantalla. */
  ruta?: string
}

export function FilaDeProducto({
  producto: p,
  ...d
}: {
  producto: Pick<ProductoDelPanel, 'nombre' | 'foto'>
} & Detalles) {
  const contenido = (
    <>
      {p.foto ? (
        // eslint-disable-next-line @next/next/no-img-element -- ya viene en dos tamaños y en WebP
        <img className={css.foto} src={p.foto.chica} width={52} height={46} alt="" loading="lazy" />
      ) : (
        <span className={css.foto} />
      )}
      <span>
        <span className={css.nombre}>{p.nombre}</span>
        {d.detalle && <span className={css.detalle}>{d.detalle}</span>}
      </span>
      <span className={css.etiqueta}>
        {d.etiqueta}
        {d.escogido && <Icono nombre="bien" />}
      </span>
    </>
  )
  if (d.ruta)
    return (
      <EnlaceDelPanel className={css.fila} href={d.ruta}>
        {contenido}
      </EnlaceDelPanel>
    )
  if (!d.alEscoger) return <div className={css.fila}>{contenido}</div>
  return (
    <button
      type="button"
      className={`${css.fila} ${d.escogido ? css[d.escogido] : ''}`}
      aria-pressed={Boolean(d.escogido)}
      onClick={d.alEscoger}
    >
      {contenido}
    </button>
  )
}

export const ListaDeProductos = (p: {
  productos: ProductoDelPanel[]
  /** Cómo se ve cada uno. */
  fila: (producto: ProductoDelPanel) => Detalles
  /** Si la lista está vacía. */
  vacia: ReactNode
}) =>
  p.productos.length === 0 ? (
    <p>{p.vacia}</p>
  ) : (
    <ul className={css.lista}>
      {p.productos.map((producto) => (
        <li key={producto.id}>
          <FilaDeProducto producto={producto} {...p.fila(producto)} />
        </li>
      ))}
    </ul>
  )
