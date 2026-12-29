import 'server-only'
import type { Tx } from '@/infraestructura/base'
import { cambios } from './esquema'

export type Cambio = { operacion: string; resumen: string; antes: unknown; despues: unknown }
type Autor = Pick<typeof cambios.$inferInsert, 'actorTipo' | 'usuarioId' | 'actorNombre'>

export async function anotarCambio(tx: Tx, autor: Autor, cambio: Cambio) {
  const [fila] = await tx
    .insert(cambios)
    .values({ ...autor, ...cambio })
    .returning({ id: cambios.id })
  return fila!.id
}
