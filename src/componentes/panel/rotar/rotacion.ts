import type { DatosPanel, ProductoDelPanel } from '@/compartido/tipos/panel'

/**
 * Se anota hacia dónde va cada producto, no solo que cambia: si otra persona ya lo movió, la marca deja de
 * contar en vez de moverlo al revés.
 */
export type Marcados = { salen: string[]; entran: string[] }
export const SIN_MARCAR: Marcados = { salen: [], entran: [] }

export const estaMarcado = (m: Marcados, p: ProductoDelPanel) =>
  (p.enCatalogo ? m.salen : m.entran).includes(p.id)

/** Qué cambiaría en la página con lo marcado. */
export function rotacion(m: Marcados, { productos, categorias, portada }: DatosPanel) {
  const cambian = productos.filter((p) => estaMarcado(m, p))
  const salen = cambian.filter((p) => p.enCatalogo)
  const entran = cambian.filter((p) => !p.enCatalogo)
  const idsQueSalen = new Set(salen.map((p) => p.id))
  const tocadas = new Set(cambian.map((p) => p.categoriaId))
  return {
    salen,
    entran,
    puestosLibres: portada.flatMap((id, i) => (id && idsQueSalen.has(id) ? [i + 1] : [])),
    /** Las categorías que cambian, con lo que mostrarían, en su orden. */
    categorias: categorias
      .filter((c) => tocadas.has(c.id))
      .map((c) => ({
        id: c.id,
        nombre: c.nombre,
        productos: productos.filter((p) => p.categoriaId === c.id && p.enCatalogo !== estaMarcado(m, p)),
      })),
  }
}
