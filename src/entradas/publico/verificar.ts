import 'server-only'
import { z } from 'zod'
import { MAXIMO_POR_PIEZA } from '@/compartido/tipos/negocio'
import type { PedidoDeVerificar, RespuestaDeVerificar } from '@/compartido/tipos/consultas'
import { preciosDeAhora } from '@/lecturas/publica'
import { ruta } from './ruta'

export const cantidad = z.int().min(1).max(MAXIMO_POR_PIEZA)
export const lineasDe = <T extends z.ZodType<{ id: string }>>(linea: T) =>
  z
    .array(linea)
    .min(1)
    .max(50)
    .refine((lineas) => new Set(lineas.map((l) => l.id)).size === lineas.length)

const esquema = z.strictObject({
  lineas: lineasDe(z.strictObject({ id: z.uuid(), cantidad, precioVistoCentavos: z.int().positive() })),
}) satisfies z.ZodType<PedidoDeVerificar>

/** Compara la caja con los precios de este momento, antes de abrir WhatsApp. */
export const verificar = ruta('verificar', esquema, async ({ lineas }) => {
  const precios = await preciosDeAhora(lineas.map((l) => l.id))
  let totalCentavos = 0
  const respuesta: RespuestaDeVerificar['lineas'] = lineas.map((l) => {
    const actual = precios.get(l.id)
    // Igual si nunca existió: no hay por qué decirlo.
    if (!actual) return { id: l.id, estado: 'retirado' }
    totalCentavos += actual.centavos * l.cantidad
    const estado = actual.centavos === l.precioVistoCentavos ? 'vigente' : 'cambio_precio'
    return { id: l.id, estado, precioCentavos: actual.centavos }
  })
  return Response.json({ lineas: respuesta, totalCentavos } satisfies RespuestaDeVerificar, {
    headers: { 'Cache-Control': 'no-store' },
  })
})
