import 'server-only'
import { attachDatabasePool } from '@vercel/functions'
import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import { registrarError } from './registro'
import { variables } from './variables'

const url = new URL(variables.DATABASE_URL)
const local = ['localhost', '127.0.0.1'].includes(url.hostname)
// El cifrado lo decide este archivo, no los parámetros de la dirección.
url.search = ''

const conexiones = new Pool({
  connectionString: url.href,
  ssl: !local,
  enableChannelBinding: !local,
  max: 5,
  idleTimeoutMillis: 5_000,
  connectionTimeoutMillis: 10_000,
})
// Sin esto, una conexión libre que se corta detiene el servidor.
conexiones.on('error', (error) => registrarError('conexiones', error))
// Cierra las conexiones libres antes de que Vercel suspenda la función.
attachDatabasePool(conexiones)

export const base = drizzle(conexiones)
export type Tx = Parameters<Parameters<typeof base.transaction>[0]>[0]
