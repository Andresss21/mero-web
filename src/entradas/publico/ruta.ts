import 'server-only'
import type { z } from 'zod'
import { ErrorDeNegocio } from '@/infraestructura/errores'
import { registrarError } from '@/infraestructura/registro'
import { comprobarOrigen } from '@/seguridad/comprobar-origen'
import { leerCuerpo } from '@/seguridad/leer-cuerpo'

const MAXIMO = 8 * 1024
const responder = (estado: number) => new Response(null, { status: estado })

/** Única forma de publicar una ruta sin sesión: mismo origen, JSON, hasta 8 KB y con la forma exacta. */
export const ruta =
  <E extends z.ZodType>(
    nombre: string,
    esquema: E,
    atender: (datos: z.output<E>) => Promise<Response> | Response,
  ) =>
  async (solicitud: Request) => {
    try {
      comprobarOrigen(solicitud)
      if (!solicitud.headers.get('content-type')?.startsWith('application/json')) return responder(400)
      const cuerpo = await leerCuerpo(solicitud, MAXIMO)
      const datos = esquema.safeParse(cuerpo && leerJson(cuerpo.toString('utf8')))
      return datos.success ? await atender(datos.data) : responder(400)
    } catch (error) {
      if (error instanceof ErrorDeNegocio) return responder(403)
      registrarError(nombre, error)
      return responder(503)
    }
  }

function leerJson(texto: string): unknown {
  try {
    return JSON.parse(texto)
  } catch {
    return undefined
  }
}
