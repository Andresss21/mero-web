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

const porCorregir = (campo: string, mensaje: string): Omit<Falla, 'ok'> => ({
  codigo: 'VALIDACION',
  mensaje: 'Hay datos por corregir.',
  campos: { [campo]: mensaje },
})

/** Restricción de la base → respuesta. Lo que no está aquí responde `INTERNO`. */
const RESTRICCIONES: Record<string, Omit<Falla, 'ok'>> = {
  marcas_clave_unica: {
    codigo: 'YA_EXISTE',
    mensaje: 'Ya existe una marca con ese nombre.',
    campos: { nombre: 'Ya existe una marca con ese nombre.' },
  },
  productos_marca: porCorregir('marca', 'La marca ya no existe.'),
  productos_categoria: porCorregir('categoriaId', 'La categoría no existe.'),
  productos_foto: porCorregir('fotoId', 'La foto ya no está. Hace falta subirla de nuevo.'),
  productos_foto_unica: porCorregir('fotoId', 'Otro producto usa esa foto.'),
  destacados_producto_en_catalogo: {
    codigo: 'CONFLICTO',
    mensaje: 'Un producto destacado ya no está en el catálogo.',
  },
}

/** Drizzle envuelve el error de Postgres dentro de `cause`. */
function errorDePostgres(error: unknown) {
  for (let e = error; e instanceof Error; e = e.cause) if (e instanceof DatabaseError) return e
}

/** Si la base rechazó un dato por una restricción (clase 23 de Postgres). */
export const esRestriccion = (error: unknown) => errorDePostgres(error)?.code?.startsWith('23') ?? false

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
