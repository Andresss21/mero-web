import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { setTimeout as esperar } from 'node:timers/promises'
import { Client } from 'pg'
import type { TestProject } from 'vitest/node'
import { migrar } from '../../scripts/base/migraciones'
import { permitirEnBase, prepararRoles } from '../../scripts/base/roles'

declare module 'vitest' {
  export interface ProvidedContext {
    conexion: { puerto: number; clave: string }
  }
}

const docker = (...args: string[]) => execFileSync('docker', args, { encoding: 'utf8' }).trim()

/** Un Postgres desechable en memoria, con una base plantilla ya migrada que cada archivo copia. */
export default async function preparar(proyecto: TestProject) {
  const clave = randomBytes(12).toString('hex')
  let id: string
  try {
    id = docker(
      ...['run', '-d', '--rm', '--label', 'mero=pruebas', '-e', `POSTGRES_PASSWORD=${clave}`],
      ...['--tmpfs', '/var/lib/postgresql', '-p', '127.0.0.1::5432', 'postgres:18-alpine'],
      ...['-c', 'fsync=off', '-c', 'max_connections=200'],
    )
  } catch {
    throw new Error('No se pudo iniciar Postgres. ¿Está abierto Docker Desktop?')
  }
  const cerrar = () => void docker('rm', '-f', id)

  try {
    const puerto = Number(docker('port', id, '5432/tcp').split(':').at(-1))
    const url = (rol: string, base: string) => `postgres://${rol}:${clave}@127.0.0.1:${puerto}/${base}`
    const conectar = async (base: string) => {
      const cliente = new Client({ connectionString: url('postgres', base) })
      await cliente.connect()
      return cliente
    }

    let admin: Client | undefined
    for (let intento = 0; !admin; intento++) {
      admin = await conectar('postgres').catch(() => undefined)
      if (!admin && intento > 100) throw new Error('Postgres no respondió en 20 segundos.')
      if (!admin) await esperar(200)
    }
    await prepararRoles(admin, { app: clave, migrador: clave })
    await admin.query('create database plantilla')
    const enPlantilla = await conectar('plantilla')
    await permitirEnBase(enPlantilla)
    await enPlantilla.end()
    await migrar(url('mero_migrador', 'plantilla'))
    await migrar(url('mero_migrador', 'plantilla')) // Repetir no debe hacer nada.
    await admin.end()
    proyecto.provide('conexion', { puerto, clave })
  } catch (error) {
    cerrar()
    throw error
  }
  return cerrar
}
