import 'server-only'
import type { Permiso } from '@/compartido/tipos/permisos'
import { ErrorDeNegocio } from '@/infraestructura/errores'
import { variables } from '@/infraestructura/variables'
import { anotarEvento, sesionActual } from '@/modulos/acceso'

/** Exige sesión, segundo factor si el ambiente lo pide, y permiso. Toda entrada privada empieza aquí. */
export async function conPermiso(permiso: Permiso) {
  const sesion = await sesionActual()
  if (!sesion) throw new ErrorDeNegocio('SIN_SESION', 'Hace falta iniciar sesión.')
  if (variables.EXIGIR_SEGUNDO_FACTOR === 'si' && !sesion.segundoFactor)
    throw new ErrorDeNegocio('FALTA_SEGUNDO_FACTOR', 'Hace falta configurar el segundo factor.')
  if (!sesion.actor.permisos.includes(permiso)) {
    await anotarEvento('sin_permiso', { usuarioId: sesion.actor.usuarioId, detalle: { permiso } })
    throw new ErrorDeNegocio('SIN_PERMISO', 'No se cuenta con permiso para esto.')
  }
  return sesion.actor
}
