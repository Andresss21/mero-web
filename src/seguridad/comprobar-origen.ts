import 'server-only'
import { ErrorDeNegocio } from '@/infraestructura/errores'

/** Rechaza lo que envía otro sitio. Next.js ya lo hace en las Server Actions, pero no en las rutas. */
export function comprobarOrigen(solicitud: Request) {
  const origen = solicitud.headers.get('origin')
  if (!origen || !URL.canParse(origen) || new URL(origen).host !== solicitud.headers.get('host'))
    throw new ErrorDeNegocio('SIN_PERMISO', 'La solicitud viene de otro sitio.')
}
