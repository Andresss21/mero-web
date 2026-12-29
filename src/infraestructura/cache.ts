import 'server-only'
import { updateTag } from 'next/cache'

/** Una sola etiqueta para todo lo público: cualquier cambio visible la vence. */
export const ETIQUETA_CATALOGO = 'catalogo'

/** Solo desde una Server Action. La siguiente carga espera los datos nuevos en vez de servir los viejos. */
export const vencerCatalogo = () => updateTag(ETIQUETA_CATALOGO)
