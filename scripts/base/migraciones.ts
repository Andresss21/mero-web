import { drizzle } from 'drizzle-orm/node-postgres'
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { readMigrationFiles } from 'drizzle-orm/migrator'
import { Client } from 'pg'

const carpeta = { migrationsFolder: './drizzle' }

/** Conexión directa, nunca la compartida: el migrador necesita la misma sesión de principio a fin. */
export async function migrar(connectionString: string) {
  const cliente = new Client({ connectionString })
  await cliente.connect()
  try {
    await cliente.query("set lock_timeout = '10s'")
    await migrate(drizzle(cliente), carpeta)
  } finally {
    await cliente.end()
  }
}

/** Cuántas migraciones del repositorio le faltan a la base. */
export async function pendientes(connectionString: string) {
  const cliente = new Client({ connectionString, connectionTimeoutMillis: 15_000 })
  await cliente.connect()
  try {
    const { rows } = await cliente.query<{ hash: string }>('select hash from drizzle.__drizzle_migrations')
    const aplicadas = new Set(rows.map((r) => r.hash))
    return readMigrationFiles(carpeta).filter((m) => !aplicadas.has(m.hash)).length
  } finally {
    await cliente.end()
  }
}
