import 'server-only'
import { eq, inArray } from 'drizzle-orm'
import type { Tx } from '@/infraestructura/base'
import { productos } from '@/modulos/catalogo/esquema'
import type { DatosDeProducto } from '@/modulos/catalogo'
import { existencias } from '@/modulos/inventario/esquema'
import type { Costos } from '@/modulos/precios'
import { productoCostos } from '@/modulos/precios/esquema'

/** Un producto con lo que guardan de él los módulos de catálogo, precios e inventario. */
export type ProductoCompleto = DatosDeProducto & Costos & { unidades: number | null }

/** Sin `ids`, todos. En el orden del catálogo. */
export async function productosCompletos(tx: Tx, ids?: string[]): Promise<ProductoCompleto[]> {
  const filas = await tx
    .select({
      id: productos.id,
      version: productos.version,
      nombre: productos.nombre,
      marcaId: productos.marcaId,
      descripcion: productos.descripcion,
      categoriaId: productos.categoriaId,
      fotoId: productos.fotoId,
      precioCentavos: productos.precioCentavos,
      descuentoCentavos: productos.descuentoCentavos,
      descuentoFin: productos.descuentoFin,
      color: productos.color,
      anchoCaja: productos.anchoCaja,
      enCatalogo: productos.enCatalogo,
      posicion: productos.posicion,
      costoCentavos: productoCostos.costoCentavos,
      envioCentavos: productoCostos.envioCentavos,
      reglaId: productoCostos.reglaId,
      valorPropio: productoCostos.valorPropio,
      unidades: existencias.unidades,
    })
    .from(productos)
    .leftJoin(productoCostos, eq(productoCostos.productoId, productos.id))
    .leftJoin(existencias, eq(existencias.productoId, productos.id))
    .where(ids && inArray(productos.id, ids))
    .orderBy(productos.categoriaId, productos.posicion, productos.id)
  return filas.map(({ descuentoCentavos, descuentoFin, ...p }) => ({
    ...p,
    descuento:
      descuentoCentavos === null
        ? null
        : { centavos: descuentoCentavos, fin: descuentoFin?.toISOString() ?? null },
  }))
}
