import 'server-only'
import { inArray } from 'drizzle-orm'
import type { Tx } from '@/infraestructura/base'
import { loNuevo } from '@/infraestructura/columnas'
import { existencias } from './esquema'

/** `null` es «sin anotar»: borra la fila. */
export async function guardarUnidades(tx: Tx, filas: { id: string; unidades: number | null }[]) {
  const vacias = filas.filter((f) => f.unidades === null).map((f) => f.id)
  const anotadas = filas.flatMap(({ id, unidades }) =>
    unidades === null ? [] : [{ productoId: id, unidades }],
  )
  if (vacias.length) await tx.delete(existencias).where(inArray(existencias.productoId, vacias))
  if (anotadas.length)
    await tx
      .insert(existencias)
      .values(anotadas)
      .onConflictDoUpdate({ target: existencias.productoId, set: loNuevo('unidades') })
}
