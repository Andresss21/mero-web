import 'server-only'
import { eq, inArray } from 'drizzle-orm'
import type { Regla } from '@/compartido/tipos/panel'
import type { Tx } from '@/infraestructura/base'
import { loNuevo } from '@/infraestructura/columnas'
import { productoCostos, reglasPrecio } from './esquema'

export type Costos = Omit<typeof productoCostos.$inferSelect, 'productoId'>

const columnas = {
  id: reglasPrecio.id,
  version: reglasPrecio.version,
  nombre: reglasPrecio.nombre,
  tipo: reglasPrecio.tipo,
  valor: reglasPrecio.valor,
  valorPorProducto: reglasPrecio.valorPorProducto,
  incluyeEnvio: reglasPrecio.incluyeEnvio,
  terminacion: reglasPrecio.terminacion,
}

export const reglasPorId = (tx: Tx, ids: string[]): Promise<Regla[]> =>
  tx.select(columnas).from(reglasPrecio).where(inArray(reglasPrecio.id, ids))

export const todasLasReglas = (tx: Tx): Promise<Regla[]> =>
  tx.select(columnas).from(reglasPrecio).orderBy(reglasPrecio.creadaEn, reglasPrecio.id)

export async function guardarReglas(tx: Tx, filas: Regla[]) {
  await tx
    .insert(reglasPrecio)
    .values(filas)
    .onConflictDoUpdate({
      target: reglasPrecio.id,
      set: loNuevo('version', 'nombre', 'tipo', 'valor', 'valorPorProducto', 'incluyeEnvio', 'terminacion'),
    })
}

export async function borrarReglas(tx: Tx, ids: string[]) {
  await tx.delete(reglasPrecio).where(inArray(reglasPrecio.id, ids))
}

/** Ids de los productos que usan la regla. */
export const productosDeRegla = async (tx: Tx, reglaId: string) =>
  (
    await tx
      .select({ id: productoCostos.productoId })
      .from(productoCostos)
      .where(eq(productoCostos.reglaId, reglaId))
  ).map((p) => p.id)

export async function guardarCostos(tx: Tx, filas: (Costos & { id: string })[]) {
  await tx
    .insert(productoCostos)
    .values(filas.map(({ id, ...costos }) => ({ productoId: id, ...costos })))
    .onConflictDoUpdate({
      target: productoCostos.productoId,
      set: loNuevo('costoCentavos', 'envioCentavos', 'reglaId', 'valorPropio'),
    })
}
