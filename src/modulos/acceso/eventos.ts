import 'server-only'
import { base } from '@/infraestructura/base'
import { registrarError } from '@/infraestructura/registro'
import { eventosSeguridad } from './esquema'

export type EventoDeSeguridad =
  | 'ingreso'
  | 'ingreso_fallido'
  | 'factor_fallido'
  | 'factor_configurado'
  | 'factor_reiniciado'
  | 'salida'
  | 'clave_cambiada'
  | 'invitacion'
  | 'persona_quitada'
  | 'sin_permiso'

/** `detalle` no lleva claves, códigos, enlaces ni el correo escrito en un intento fallido. */
export async function anotarEvento(
  tipo: EventoDeSeguridad,
  datos: { usuarioId?: string | null; ip?: string | null; detalle?: Record<string, string> } = {},
) {
  try {
    await base.insert(eventosSeguridad).values({ tipo, ...datos })
  } catch (error) {
    // Perder una anotación no debe abrir ni cerrar la puerta a nadie.
    registrarError(`anotar ${tipo}`, error)
  }
}
