import { precioVigente } from '@/compartido/funciones/precio-vigente'
import { coincide } from '@/compartido/funciones/texto'
import type { CatalogoPublico } from '@/compartido/tipos/catalogo'

export type Filtros = {
  /** Vacía: todas. */
  categoria: string
  texto: string
  orden: '' | 'menor' | 'mayor'
}

/** Productos que cumplen los filtros. Sin orden por precio, conserva el del catálogo. */
export function filtrar(
  { productos, categorias, marcas }: CatalogoPublico,
  { categoria, texto, orden }: Filtros,
  ahora: number,
) {
  const nombre = (lista: { id: string; nombre: string }[], id: string | null) =>
    lista.find((x) => x.id === id)?.nombre ?? ''
  const hallados = productos.filter(
    (p) =>
      (!categoria || p.categoriaId === categoria) &&
      coincide(
        [p.nombre, p.descripcion, nombre(categorias, p.categoriaId), nombre(marcas, p.marcaId)].join(' '),
        texto,
      ),
  )
  if (!orden) return hallados
  const signo = orden === 'menor' ? 1 : -1
  const precio = (p: (typeof productos)[number]) =>
    precioVigente(p.precioCentavos, p.descuento, ahora).finalCentavos
  return hallados.sort((a, b) => signo * (precio(a) - precio(b)))
}
