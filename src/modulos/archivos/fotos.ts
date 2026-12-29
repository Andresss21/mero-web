import 'server-only'
import { inArray, sql } from 'drizzle-orm'
import type { Tx } from '@/infraestructura/base'
import { fotos } from './esquema'

/** Una foto libre se borra a los siete días. */
export async function marcarUso(tx: Tx, enUso: string[], libres: string[]) {
  if (enUso.length) await tx.update(fotos).set({ libreDesde: null }).where(inArray(fotos.id, enUso))
  if (libres.length)
    await tx
      .update(fotos)
      .set({ libreDesde: sql`now()` })
      .where(inArray(fotos.id, libres))
}
