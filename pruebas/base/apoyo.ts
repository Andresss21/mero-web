import { Client } from 'pg'
import { inject, vi } from 'vitest'

export type Rol = 'postgres' | 'mero_app' | 'mero_migrador'

export const urlDe = (rol: Rol, base: string) => {
  const { puerto, clave } = inject('conexion')
  return `postgres://${rol}:${clave}@127.0.0.1:${puerto}/${base}`
}

export async function conectar(rol: Rol, base: string) {
  const cliente = new Client({ connectionString: urlDe(rol, base) })
  await cliente.connect()
  return cliente
}

/** Copia la plantilla migrada. Cada archivo de pruebas usa la suya. */
export async function baseNueva() {
  const nombre = `prueba_${crypto.randomUUID().replaceAll('-', '')}`
  const admin = await conectar('postgres', 'postgres')
  // Dos copias a la vez de la misma plantilla chocan: se hace fila.
  await admin.query('select pg_advisory_lock(1)')
  await admin.query(`create database ${nombre} template plantilla`)
  await admin.query(`grant connect on database ${nombre} to mero_app`)
  await admin.end()
  return nombre
}

/** Lo que necesita `variables.ts`. Se llama antes de importar código del servidor. */
export function prepararVariables(base: string) {
  vi.stubEnv('DATABASE_URL', urlDe('mero_app', base))
  vi.stubEnv('BETTER_AUTH_SECRETS', `1:${crypto.randomUUID()}${crypto.randomUUID()}`)
}
