import 'server-only'
import type { Tx } from '@/infraestructura/base'
import { ajustes } from './esquema'

export const inventarioActivo = async (tx: Tx) => (await tx.select().from(ajustes))[0]!.inventarioActivo

/** La tabla tiene una sola fila. */
export async function activarInventario(tx: Tx, activo: boolean) {
  await tx.update(ajustes).set({ inventarioActivo: activo })
}
