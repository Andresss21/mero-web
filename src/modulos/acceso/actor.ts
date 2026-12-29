import 'server-only'
import type { Permiso } from '@/compartido/tipos/permisos'
import type { TipoDeActor } from '@/compartido/tipos/valores'

/** Quien hace un cambio. Las operaciones lo reciben en vez de la sesión, para servir a otras entradas. */
export type Actor = {
  tipo: TipoDeActor
  usuarioId: string | null
  nombre: string
  permisos: readonly Permiso[]
}

/**
 * Quien hace esta solicitud, o `null` si no hay sesión.
 * TODO entrega 5: leerla de Better Auth. Mientras tanto nadie entra.
 */
export const actorActual = async (): Promise<Actor | null> => null
