import 'server-only'
import { asc, eq, inArray } from 'drizzle-orm'
import type { Tx } from '@/infraestructura/base'
import { destacados } from './esquema'

/** Cinco lugares, en orden de puesto. `null` es un puesto libre. */
export type Portada = (string | null)[]

export const leerPortada = async (tx: Tx): Promise<Portada> =>
  (await tx.select().from(destacados).orderBy(asc(destacados.puesto))).map((d) => d.productoId)

const cambiados = (antes: Portada, despues: Portada) =>
  antes.flatMap((id, i) => (id === despues[i] ? [] : [i + 1]))

/** Va antes de sacar productos del catálogo. */
export async function vaciarPuestos(tx: Tx, antes: Portada, despues: Portada) {
  const puestos = cambiados(antes, despues)
  if (puestos.length)
    await tx.update(destacados).set({ productoId: null }).where(inArray(destacados.puesto, puestos))
}

/** Va después de ponerlos en el catálogo. */
export async function llenarPuestos(tx: Tx, antes: Portada, despues: Portada) {
  for (const puesto of cambiados(antes, despues)) {
    const productoId = despues[puesto - 1]
    if (productoId) await tx.update(destacados).set({ productoId }).where(eq(destacados.puesto, puesto))
  }
}
