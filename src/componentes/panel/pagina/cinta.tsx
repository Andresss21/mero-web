import type { DatosPanel, ProductoDelPanel } from '@/compartido/tipos/panel'
import css from './pagina.module.css'

/** No son categorías; ninguna puede llamarse así. */
export const TODO = '*'
export const FUERA = '-'

/** Qué parte del catálogo se ve. */
export function Cinta(p: {
  categorias: (DatosPanel['categorias'][number] & { productos: ProductoDelPanel[] })[]
  fuera: number
  valor: string
  alCambiar: (valor: string) => void
}) {
  const total = p.categorias.reduce((n, c) => n + c.productos.length, 0)
  const opcion = (valor: string, nombre: string, cantidad: number, foto?: string) => (
    <button key={valor} type="button" aria-pressed={valor === p.valor} onClick={() => p.alCambiar(valor)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- ya viene en dos tamaños y en WebP */}
      {foto && <img src={foto} width={46} height={40} alt="" />}
      {nombre} {cantidad}
    </button>
  )
  return (
    <div className={css.cinta} role="group" aria-label="Categorías">
      {opcion(TODO, 'Todo', total)}
      {opcion(FUERA, 'Fuera', p.fuera)}
      {p.categorias.map((c) => opcion(c.id, c.nombreCorto, c.productos.length, c.productos[0]?.foto?.chica))}
    </div>
  )
}
