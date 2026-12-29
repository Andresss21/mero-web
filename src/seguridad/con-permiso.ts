import 'server-only'
import type { Permiso } from '@/compartido/tipos/permisos'
import { ErrorDeNegocio } from '@/infraestructura/errores'
import { actorActual } from '@/modulos/acceso'

/** Exige sesión y permiso; si falta uno, corta. Toda entrada privada empieza aquí. */
export async function conPermiso(permiso: Permiso) {
  const actor = await actorActual()
  if (!actor) throw new ErrorDeNegocio('SIN_SESION', 'Hace falta iniciar sesión.')
  if (!actor.permisos.includes(permiso))
    throw new ErrorDeNegocio('SIN_PERMISO', 'No se cuenta con permiso para esto.')
  return actor
}
