import 'server-only'
import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { APIError, createAuthMiddleware } from 'better-auth/api'
import { admin, haveIBeenPwned, twoFactor } from 'better-auth/plugins'
import { CLAVE_MAXIMA, CLAVE_MINIMA } from '@/compartido/tipos/negocio'
import { base } from '@/infraestructura/base'
import { registrarError } from '@/infraestructura/registro'
import { direccionDelSitio, variables } from '@/infraestructura/variables'
import { cifrarClave, comprobarClave } from './claves'
import * as esquema from './esquema'
import { anotarEvento } from './eventos'

const DIA = 24 * 60 * 60

/** Solo se usa dentro de este módulo: las llamadas a `auth.api` no comprueban el origen. */
export const auth = betterAuth({
  appName: 'Mero',
  baseURL: direccionDelSitio,
  secrets: variables.BETTER_AUTH_SECRETS,
  // Cada versión de prueba de Vercel tiene dos direcciones: la de la rama y la propia.
  trustedOrigins: variables.VERCEL_ENV === 'preview' ? [`https://${variables.VERCEL_URL}`] : [],
  database: drizzleAdapter(base, { provider: 'pg', schema: esquema, transaction: true }),
  telemetry: { enabled: false },
  logger: {
    level: 'error',
    log: (_nivel, _mensaje, ...datos) =>
      registrarError(
        'better-auth',
        datos.find((d) => d instanceof Error),
      ),
  },
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: CLAVE_MINIMA,
    maxPasswordLength: CLAVE_MAXIMA,
    password: { hash: cifrarClave, verify: comprobarClave },
    revokeSessionsOnPasswordReset: true,
    onPasswordReset: ({ user }) => anotarEvento('clave_cambiada', { usuarioId: user.id }),
  },
  verification: { storeIdentifier: 'hashed' },
  session: { expiresIn: 7 * DIA, updateAge: DIA },
  rateLimit: {
    enabled: true,
    storage: 'database',
    customRules: {
      '/sign-in/email': { window: 60, max: 5 },
      '/reset-password': { window: 60, max: 5 },
    },
  },
  advanced: {
    // Lo escribe Vercel; el visitante no puede falsificarlo.
    ipAddress: { ipAddressHeaders: ['x-vercel-forwarded-for'] },
    // Explícitos porque Better Auth los apaga al correr pruebas.
    disableOriginCheck: false,
    disableCSRFCheck: false,
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      // Un dispositivo de confianza se saltaría el segundo factor durante 30 días.
      if (ctx.path.startsWith('/two-factor/') && ctx.body?.trustDevice) throw new APIError('BAD_REQUEST')
    }),
  },
  plugins: [
    admin(),
    twoFactor({ issuer: 'Mero' }),
    haveIBeenPwned({ enabled: variables.VERCEL_ENV === 'production' }),
  ],
})
