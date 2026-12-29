import 'server-only'
import { headers } from 'next/headers'
import { cache } from 'react'
import type { Permiso } from '@/compartido/tipos/permisos'
import type { TipoDeActor } from '@/compartido/tipos/valores'
import { auth } from './auth'
import { permisosDe } from './permisos'

/** Quien hace un cambio. Las operaciones lo reciben en vez de la sesión, para servir a otras entradas. */
export type Actor = {
  tipo: TipoDeActor
  usuarioId: string | null
  nombre: string
  permisos: readonly Permiso[]
}

export type Sesion = { actor: Actor; segundoFactor: boolean }

/** Aunque se use a diario. Antes de guardar datos reales se baja a 7 días o menos. */
const DURACION_MAXIMA = 30 * 24 * 60 * 60 * 1000

/** La sesión de esta solicitud, leída de la base, o `null`. En una pantalla se consulta una sola vez. */
export const sesionActual = cache(async (): Promise<Sesion | null> => {
  const s = await auth.api.getSession({
    headers: await headers(),
    // Una pantalla no puede escribir cookies. La renueva `MantenerSesion`.
    query: { disableRefresh: true },
  })
  if (!s || Date.now() - s.session.createdAt.getTime() > DURACION_MAXIMA) return null
  return {
    actor: {
      tipo: 'persona',
      usuarioId: s.user.id,
      nombre: s.user.name,
      permisos: permisosDe(s.user.role ?? null),
    },
    segundoFactor: s.user.twoFactorEnabled ?? false,
  }
})
