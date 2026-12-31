import { coincide } from '@/compartido/funciones/texto'
import type { DatosPanel, ProductoDelPanel } from '@/compartido/tipos/panel'

export type Filtro = { texto: string; categoriaId: string }

/**
 * Busca por nombre, marca, descripción y categoría, y ordena como la página: por categoría.
 * Una sola forma de buscar en todo el panel.
 */
export function filtrar(
  productos: ProductoDelPanel[],
  { texto, categoriaId }: Filtro,
  { marcas, categorias }: Pick<DatosPanel, 'marcas' | 'categorias'>,
) {
  const marca = new Map(marcas.map((m) => [m.id, m.nombre]))
  return categorias
    .filter((c) => !categoriaId || c.id === categoriaId)
    .flatMap((c) =>
      productos.filter(
        (p) =>
          p.categoriaId === c.id &&
          coincide([p.nombre, marca.get(p.marcaId ?? ''), p.descripcion, c.nombre].join(' '), texto),
      ),
    )
}
