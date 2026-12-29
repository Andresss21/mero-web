import 'server-only'
import { asc, eq, inArray, min, sql } from 'drizzle-orm'
import type { Descuento } from '@/compartido/tipos/catalogo'
import type { Tx } from '@/infraestructura/base'
import { loNuevo } from '@/infraestructura/columnas'
import { productos } from './esquema'

export type DatosDeProducto = Pick<
  typeof productos.$inferSelect,
  | 'id'
  | 'version'
  | 'nombre'
  | 'marcaId'
  | 'descripcion'
  | 'categoriaId'
  | 'fotoId'
  | 'precioCentavos'
  | 'color'
  | 'anchoCaja'
  | 'enCatalogo'
  | 'posicion'
> & { descuento: Descuento | null }

export async function guardarProductos(tx: Tx, filas: DatosDeProducto[]) {
  await tx
    .insert(productos)
    .values(
      filas.map(({ descuento, ...p }) => ({
        ...p,
        descuentoCentavos: descuento?.centavos ?? null,
        descuentoFin: descuento?.fin ? new Date(descuento.fin) : null,
      })),
    )
    .onConflictDoUpdate({
      target: productos.id,
      set: {
        ...loNuevo('version', 'nombre', 'marcaId', 'descripcion', 'categoriaId', 'fotoId', 'precioCentavos'),
        ...loNuevo('descuentoCentavos', 'descuentoFin', 'color', 'anchoCaja', 'enCatalogo', 'posicion'),
        actualizadoEn: sql`now()`,
      },
    })
}

export async function borrarProductos(tx: Tx, ids: string[]) {
  await tx.delete(productos).where(inArray(productos.id, ids))
}

/** Todos los de la categoría, en su orden, también los que están fuera del catálogo. */
export const ordenDeCategoria = (tx: Tx, categoriaId: string) =>
  tx
    .select({ id: productos.id, enCatalogo: productos.enCatalogo })
    .from(productos)
    .where(eq(productos.categoriaId, categoriaId))
    .orderBy(asc(productos.posicion), asc(productos.id))

/** No sube la versión: ordenar no estorba a quien edita una ficha. */
export async function ordenarProductos(tx: Tx, ids: string[]) {
  const lista = sql`${sql.param(ids)}::uuid[]`
  await tx
    .update(productos)
    .set({ posicion: sql`array_position(${lista}, ${productos.id})` })
    .where(sql`${productos.id} = any(${lista})`)
}

export async function primeraPosicion(tx: Tx, categoriaId: string) {
  const [fila] = await tx
    .select({ menor: min(productos.posicion) })
    .from(productos)
    .where(eq(productos.categoriaId, categoriaId))
  return (fila?.menor ?? 1) - 1
}
