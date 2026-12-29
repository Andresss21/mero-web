import 'server-only'
import { z } from 'zod'

const direccion = z.url({ protocol: /^https?$/ })
const dominio = z.string().optional()

const esquema = z.object({
  /** Conexión compartida de Neon, con el rol mero_app. */
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  /** `1:clave`. Para cambiarla, `2:nueva,1:vieja`: firma con la primera y aún lee lo cifrado con las demás. */
  BETTER_AUTH_SECRETS: z
    .string()
    .regex(/^\d+:[^,]{32,}(,\d+:[^,]{32,})*$/)
    .transform((texto) =>
      texto.split(',').map((parte) => {
        const corte = parte.indexOf(':')
        return { version: Number(parte.slice(0, corte)), value: parte.slice(corte + 1) }
      }),
    ),
  /** Dirección del sitio. En Vercel no hace falta: sale de las que siguen. */
  BETTER_AUTH_URL: direccion.optional(),
  /** Obliga a configurar el segundo factor. Debe ser `si` antes de guardar datos reales. */
  EXIGIR_SEGUNDO_FACTOR: z.enum(['si', 'no']).default('no'),
  // Las pone Vercel al conectar el almacén de fotos: una, la otra o las dos.
  BLOB_STORE_ID: z.string().optional(),
  BLOB_READ_WRITE_TOKEN: z.string().optional(),
  // Las pone Vercel.
  VERCEL_ENV: z.enum(['production', 'preview', 'development']).optional(),
  VERCEL_URL: dominio,
  VERCEL_BRANCH_URL: dominio,
  VERCEL_PROJECT_PRODUCTION_URL: dominio,
})

const leidas = esquema.safeParse(process.env)
if (!leidas.success) {
  // Solo los nombres: un valor mal escrito puede ser una clave.
  const nombres = leidas.error.issues.map((i) => i.path.join('.')).join(', ')
  throw new Error(`Variables que faltan o están mal: ${nombres}`)
}

export const variables = leidas.data

const enVercel =
  variables.VERCEL_ENV === 'production'
    ? variables.VERCEL_PROJECT_PRODUCTION_URL
    : (variables.VERCEL_BRANCH_URL ?? variables.VERCEL_URL)

export const direccionDelSitio =
  variables.BETTER_AUTH_URL ?? (enVercel ? `https://${enVercel}` : 'http://localhost:3000')
