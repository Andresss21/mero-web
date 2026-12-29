import 'server-only'
import { eq } from 'drizzle-orm'
import type { Tx } from '@/infraestructura/base'
import { cambios } from './esquema'

/** Sube si cambia la forma de lo guardado: un cambio con otro formato no se puede deshacer. */
export const FORMATO = 1

type Nuevo = Omit<typeof cambios.$inferInsert, 'id' | 'formato' | 'creadoEn'>

export async function anotarCambio(tx: Tx, cambio: Nuevo) {
  const [fila] = await tx
    .insert(cambios)
    .values({ ...cambio, formato: FORMATO })
    .returning({ id: cambios.id })
  return fila!.id
}

export const cambioPorId = async (tx: Tx, id: string) =>
  (await tx.select().from(cambios).where(eq(cambios.id, id)))[0]
