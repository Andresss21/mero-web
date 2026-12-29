import 'server-only'
import { getIP } from 'better-auth/api'
import { registrarError } from '@/infraestructura/registro'
import { auth } from './auth'
import { anotarEvento, type EventoDeSeguridad } from './eventos'

const PREFIJO = '/api/auth'

/** Las únicas rutas de Better Auth que se pueden llamar. Registro, administración y demás no existen. */
const ABIERTAS = new Set([
  'GET /get-session',
  'POST /sign-in/email',
  'POST /sign-out',
  'POST /reset-password',
  'POST /two-factor/enable',
  'POST /two-factor/verify-totp',
  'POST /two-factor/verify-backup-code',
])

/** Lo que las pantallas necesitan. Better Auth agrega el token de sesión, que un script podría robar. */
const VISIBLES = ['code', 'twoFactorRedirect', 'totpURI', 'backupCodes'] as const

type Cuerpo = Partial<Record<(typeof VISIBLES)[number], unknown>> & { user?: { id?: string } }

export async function atenderAcceso(solicitud: Request) {
  const ruta = new URL(solicitud.url).pathname.slice(PREFIJO.length)
  if (!ABIERTAS.has(`${solicitud.method} ${ruta}`)) return new Response(null, { status: 404 })
  try {
    const previo = await quienEs(solicitud, ruta)
    const respuesta = await auth.handler(solicitud)
    const cuerpo = (await respuesta.json().catch(() => null)) as Cuerpo | null

    const evento = eventoDe(ruta, respuesta.status, cuerpo, previo.verificando)
    if (evento)
      await anotarEvento(evento, {
        usuarioId: cuerpo?.user?.id ?? previo.usuarioId,
        ip: getIP(solicitud, auth.options),
      })

    const headers = new Headers({ 'Cache-Control': 'no-store' })
    for (const cookie of respuesta.headers.getSetCookie()) headers.append('Set-Cookie', cookie)
    const visible = Object.fromEntries(
      VISIBLES.filter((c) => cuerpo?.[c] !== undefined).map((c) => [c, cuerpo![c]]),
    )
    return Response.json(visible, { status: respuesta.status, headers })
  } catch (error) {
    registrarError(`acceso ${ruta}`, error)
    return Response.json({}, { status: 500 })
  }
}

/** Se averigua antes, porque la solicitud puede cerrar la sesión o gastar la ficha. */
async function quienEs(solicitud: Request, ruta: string) {
  if (ruta === '/sign-out') {
    const s = await auth.api.getSession({ headers: solicitud.headers, query: { disableRefresh: true } })
    return { usuarioId: s?.user.id ?? null, verificando: false }
  }
  if (ruta.startsWith('/two-factor/verify')) {
    // Tras una clave correcta, una cookie `ficha.firma` identifica a quien debe el segundo factor.
    const { authCookies, createAuthCookie, internalAdapter } = await auth.$context
    const cookies = new Map(
      (solicitud.headers.get('cookie') ?? '').split(/; */).map((c) => {
        const corte = c.indexOf('=')
        return [c.slice(0, corte), c.slice(corte + 1)]
      }),
    )
    const ficha = cookies.get(createAuthCookie('two_factor').name)?.split('.')[0]
    if (ficha && !cookies.has(authCookies.sessionToken.name)) {
      const pendiente = await internalAdapter.findVerificationValue(ficha)
      return { usuarioId: pendiente?.value ?? null, verificando: true }
    }
  }
  return { usuarioId: null, verificando: false }
}

function eventoDe(
  ruta: string,
  estado: number,
  cuerpo: Cuerpo | null,
  verificando: boolean,
): EventoDeSeguridad | undefined {
  // Lo que el límite ya rechazó no se anota: llenaría la tabla.
  if (estado === 429) return
  const bien = estado === 200
  if (ruta === '/sign-in/email') {
    if (!bien) return 'ingreso_fallido'
    return cuerpo?.twoFactorRedirect ? undefined : 'ingreso'
  }
  if (ruta === '/sign-out' && bien) return 'salida'
  if (ruta.startsWith('/two-factor/verify')) {
    if (!bien) return 'factor_fallido'
    return verificando ? 'ingreso' : 'factor_configurado'
  }
}
