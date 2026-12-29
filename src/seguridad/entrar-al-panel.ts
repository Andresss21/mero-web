import 'server-only'
import { redirect } from 'next/navigation'
import { ErrorDeNegocio } from '@/infraestructura/errores'
import { conPermiso } from './con-permiso'

/**
 * Para pantallas: lleva a iniciar sesión o a configurar el segundo factor. Los datos los protege cada
 * `accion()` y `lectura()`, porque Next.js no repite un `layout` al pasar de una pantalla a otra.
 */
export async function entrarAlPanel() {
  try {
    return await conPermiso('panel:leer')
  } catch (error) {
    if (error instanceof ErrorDeNegocio) {
      if (error.codigo === 'SIN_SESION') redirect('/panel/entrar')
      if (error.codigo === 'FALTA_SEGUNDO_FACTOR') redirect('/panel/segundo-factor')
      if (error.codigo === 'SIN_PERMISO') return null
    }
    throw error
  }
}
