import 'server-only'
import { sql } from 'drizzle-orm'
import { base, type Tx } from '@/infraestructura/base'
import type { Evento } from '@/infraestructura/cache'
import type { Actor } from '@/modulos/acceso'
import { anotarCambio, type Cambio } from '@/modulos/bitacora'

/** Número del candado de cada ámbito. Dos escrituras del mismo ámbito hacen fila. */
const AMBITOS = { panel: 1 }

type Trabajo<T> = { datos: T; eventos: Evento[]; cambio: Cambio }
export type Escrito<T> = { datos: T; eventos: Evento[]; cambio: { id: string; resumen: string } }

/**
 * Toda escritura del dashboard pasa por aquí. Lo que hace `trabajo` y su registro en `cambios` se
 * guardan juntos o no se guardan. Las lecturas de `trabajo` ya ven lo que guardó quien iba antes.
 */
export const escribir = <T>(
  { ambito, actor }: { ambito: keyof typeof AMBITOS; actor: Actor },
  trabajo: (tx: Tx) => Promise<Trabajo<T>>,
): Promise<Escrito<T>> =>
  base.transaction(async (tx) => {
    // El tercero suelta el candado si el servidor se congela con la transacción abierta.
    await tx.execute(sql`select set_config('lock_timeout', '5s', true),
      set_config('statement_timeout', '15s', true),
      set_config('idle_in_transaction_session_timeout', '20s', true)`)
    await tx.execute(sql`select pg_advisory_xact_lock(${AMBITOS[ambito]})`)

    const { datos, eventos, cambio } = await trabajo(tx)
    const id = await anotarCambio(
      tx,
      { actorTipo: actor.tipo, usuarioId: actor.usuarioId, actorNombre: actor.nombre },
      cambio,
    )
    return { datos, eventos, cambio: { id, resumen: cambio.resumen } }
  })
