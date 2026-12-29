import 'server-only'
import { updateTag } from 'next/cache'

/** Una sola etiqueta para todo lo público: cualquier cambio visible la vence. */
export const ETIQUETA_CATALOGO = 'catalogo'

export type Evento = 'catalogo.cambio' | 'portada.cambio' | 'marcas.cambio'

const ETIQUETAS: Record<Evento, string[]> = {
  'catalogo.cambio': [ETIQUETA_CATALOGO],
  'portada.cambio': [ETIQUETA_CATALOGO],
  'marcas.cambio': [ETIQUETA_CATALOGO],
}

/** Solo desde una Server Action. La siguiente carga espera los datos nuevos en vez de servir los viejos. */
export const vencer = (eventos: Evento[]) =>
  new Set(eventos.flatMap((e) => ETIQUETAS[e])).forEach((etiqueta) => updateTag(etiqueta))
