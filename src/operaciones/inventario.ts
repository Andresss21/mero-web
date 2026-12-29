import 'server-only'
import { z } from 'zod'
import { ErrorDeNegocio } from '@/infraestructura/errores'
import type { Actor } from '@/modulos/acceso'
import { inventarioActivo } from '@/modulos/bitacora'
import { escribir } from './escribir'

export const entradaInventario = z.strictObject({ activo: z.boolean(), antes: z.boolean() })

/** Al apagarlo, las unidades anotadas se conservan. */
export const cambiarInventario = (actor: Actor, d: z.output<typeof entradaInventario>) =>
  escribir(actor, 'cambiarInventario', async (tx) => {
    const actual = await inventarioActivo(tx)
    if (actual !== d.antes) throw new ErrorDeNegocio('CONFLICTO', 'Otra persona cambió este ajuste.')
    return {
      antes: { inventarioActivo: actual },
      despues: { inventarioActivo: d.activo },
      resumen: d.activo ? 'Se activó el inventario' : 'Se desactivó el inventario',
      responder: () => ({ activo: d.activo }),
    }
  })
