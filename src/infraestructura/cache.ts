import 'server-only'
import { setTimeout as esperar } from 'node:timers/promises'
import { revalidateTag, updateTag } from 'next/cache'
import { after } from 'next/server'
import { registrarError } from './registro'

/** Una sola etiqueta para todo lo público: cualquier cambio visible la vence. */
export const ETIQUETA_CATALOGO = 'catalogo'

export type Evento = 'catalogo.cambio' | 'portada.cambio' | 'marcas.cambio'

const ETIQUETAS: Record<Evento, string[]> = {
  'catalogo.cambio': [ETIQUETA_CATALOGO],
  'portada.cambio': [ETIQUETA_CATALOGO],
  'marcas.cambio': [ETIQUETA_CATALOGO],
}

/** Lo que puede tardar en generarse una página que empezó antes del cambio. */
const MARGEN = 5000

/**
 * Solo desde una Server Action. La siguiente carga espera los datos nuevos en vez de servir los viejos.
 *
 * Next.js fecha cada página al terminar de generarla: si empezó antes del cambio y termina después, queda
 * guardada con los datos viejos como si fuera nueva. Por eso se vence otra vez un momento más tarde.
 */
export function vencer(eventos: Evento[]) {
  const etiquetas = new Set(eventos.flatMap((e) => ETIQUETAS[e]))
  if (etiquetas.size === 0) return
  etiquetas.forEach((etiqueta) => updateTag(etiqueta))
  after(async () => {
    try {
      await esperar(MARGEN)
      etiquetas.forEach((etiqueta) => revalidateTag(etiqueta, { expire: 0 }))
    } catch (error) {
      registrarError('vencer caché otra vez', error)
    }
  })
}
