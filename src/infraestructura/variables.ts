import 'server-only'
import { z } from 'zod'

const esquema = z.object({
  /** Conexión compartida de Neon, con el rol mero_app. */
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
})

const leidas = esquema.safeParse(process.env)
if (!leidas.success) {
  // Solo los nombres: un valor mal escrito puede ser una clave.
  const nombres = leidas.error.issues.map((i) => i.path.join('.')).join(', ')
  throw new Error(`Variables que faltan o están mal: ${nombres}`)
}

export const variables = leidas.data
