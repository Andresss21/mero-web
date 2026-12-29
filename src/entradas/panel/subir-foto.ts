import 'server-only'
import { after } from 'next/server'
import type { FotoPublica } from '@/compartido/tipos/catalogo'
import type { Codigo, Resultado } from '@/compartido/tipos/resultado'
import { aFalla, ErrorDeNegocio } from '@/infraestructura/errores'
import { registrarError } from '@/infraestructura/registro'
import { guardarFoto, limpiarFotos } from '@/modulos/archivos'
import { comprobarOrigen } from '@/seguridad/comprobar-origen'
import { conPermiso } from '@/seguridad/con-permiso'
import { leerCuerpo } from '@/seguridad/leer-cuerpo'

/** Vercel corta en 4.5 MB. */
const MAXIMO = 4 * 1024 * 1024

const ESTADOS: Partial<Record<Codigo, number>> = {
  SIN_SESION: 401,
  FALTA_SEGUNDO_FACTOR: 403,
  SIN_PERMISO: 403,
  VALIDACION: 400,
}

/**
 * Recibe la imagen como cuerpo: `fetch('/api/panel/fotos', { method: 'POST', body: archivo })`.
 * Es una ruta porque las Server Actions admiten 1 MB.
 */
export async function subirFoto(solicitud: Request) {
  try {
    comprobarOrigen(solicitud)
    await conPermiso('catalogo:escribir')
    const archivo = await leerCuerpo(solicitud, MAXIMO)
    if (!archivo)
      throw new ErrorDeNegocio('VALIDACION', 'La foto pesa más de 4 MB.', { foto: 'Pesa más de 4 MB.' })
    const foto = await guardarFoto(archivo)
    after(() => limpiarFotos().catch((error) => registrarError('limpiar fotos', error)))
    return Response.json({ ok: true, datos: foto } satisfies Resultado<FotoPublica & { id: string }>)
  } catch (error) {
    const falla = aFalla(error, 'subir foto')
    return Response.json(falla, { status: ESTADOS[falla.codigo] ?? 500 })
  }
}
