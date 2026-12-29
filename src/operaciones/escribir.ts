import 'server-only'
import { sql } from 'drizzle-orm'
import { base, type Tx } from '@/infraestructura/base'
import type { Evento } from '@/infraestructura/cache'
import { ErrorDeNegocio } from '@/infraestructura/errores'
import type { Actor } from '@/modulos/acceso'
import { anotarCambio } from '@/modulos/bitacora'
import { aplicar, type Estado } from './estado'

/** Un solo candado para todo el dashboard: dos escrituras hacen fila. */
const CANDADO = 1

type Trabajo<T> = {
  antes: Estado
  despues: Estado
  /** Para el aviso y el historial: «Se rotaron 4 productos». */
  resumen: string
  revierteId?: string
  /** Lo que recibe el dashboard, una vez guardado. */
  responder: () => T | Promise<T>
}
/** Sin `cambio` cuando ya estaba todo como se pidió. */
export type Escrito<T> = { datos: T; eventos: Evento[]; cambio?: { id: string; resumen: string } }

/**
 * Toda escritura del dashboard pasa por aquí. El cambio y su registro en `cambios` se guardan juntos
 * o no se guardan. Las lecturas de `trabajo` ya ven lo que guardó quien iba antes.
 */
export const escribir = <T>(
  actor: Actor,
  operacion: string,
  trabajo: (tx: Tx) => Promise<Trabajo<T>>,
): Promise<Escrito<T>> =>
  base.transaction(async (tx) => {
    // El tercero suelta el candado si el servidor se congela con la transacción abierta.
    await tx.execute(sql`select set_config('lock_timeout', '5s', true),
      set_config('statement_timeout', '15s', true),
      set_config('idle_in_transaction_session_timeout', '20s', true)`)
    await tx.execute(sql`select pg_advisory_xact_lock(${CANDADO})`)

    const { antes, despues, resumen, revierteId, responder } = await trabajo(tx)
    const cambiado = await aplicar(tx, antes, despues)
    if (!cambiado) return { datos: await responder(), eventos: [] }
    // `accion()` pide el permiso general; este mira lo que de verdad cambió. Al fallar, nada se guarda.
    if (!cambiado.permisos.every((p) => actor.permisos.includes(p)))
      throw new ErrorDeNegocio('SIN_PERMISO', 'No se cuenta con permiso para esto.')
    const id = await anotarCambio(tx, {
      operacion,
      resumen,
      revierteId,
      antes: cambiado.antes,
      despues: cambiado.despues,
      actorTipo: actor.tipo,
      usuarioId: actor.usuarioId,
      actorNombre: actor.nombre,
    })
    return { datos: await responder(), eventos: cambiado.eventos, cambio: { id, resumen } }
  })
