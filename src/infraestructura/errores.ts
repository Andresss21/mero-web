import 'server-only'
import { DatabaseError } from 'pg'
import type { Codigo, Falla } from '@/compartido/tipos/resultado'
import { registrarError } from './registro'

/** Lo lanza una operación cuando no puede seguir. Deshace la transacción y su mensaje llega a la persona. */
export class ErrorDeNegocio extends Error {
  override name = 'ErrorDeNegocio'
  constructor(
    readonly codigo: Codigo,
    mensaje: string,
    readonly campos?: Record<string, string>,
  ) {
    super(mensaje)
  }
}

/** Restricción de la base → respuesta. Lo que no está aquí responde `INTERNO`. */
const RESTRICCIONES: Record<string, Omit<Falla, 'ok'>> = {
  marcas_clave_unica: {
    codigo: 'YA_EXISTE',
    mensaje: 'Ya existe una marca con ese nombre.',
    campos: { nombre: 'Ya existe una marca con ese nombre.' },
  },
}

/** Drizzle envuelve el error de Postgres dentro de `cause`. */
function errorDePostgres(error: unknown) {
  for (let e = error; e instanceof Error; e = e.cause) if (e instanceof DatabaseError) return e
}

/** Convierte cualquier error en una respuesta segura para el navegador. */
export function aFalla(error: unknown, donde: string): Falla {
  if (error instanceof ErrorDeNegocio)
    return {
      ok: false,
      codigo: error.codigo,
      mensaje: error.message,
      ...(error.campos && { campos: error.campos }),
    }

  const pg = errorDePostgres(error)
  const conocida =
    pg?.constraint && Object.hasOwn(RESTRICCIONES, pg.constraint) ? RESTRICCIONES[pg.constraint] : undefined
  if (conocida) return { ok: false, ...conocida }
  if (pg?.code === '55P03')
    return {
      ok: false,
      codigo: 'OCUPADO',
      mensaje: 'Se está guardando otro cambio. Se puede intentar de nuevo.',
    }

  registrarError(donde, error)
  return { ok: false, codigo: 'INTERNO', mensaje: 'Ocurrió un error. Se puede intentar de nuevo.' }
}
