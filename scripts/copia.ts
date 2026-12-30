// pnpm db:copiar [--produccion]  guarda la base en copias/ y comprueba que se pueda restaurar
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { Client } from 'pg'
import { postgresDesechable } from '../pruebas/postgres'
import { conectar } from './base/conexion'

const { values: opciones } = parseArgs({ options: { produccion: { type: 'boolean' } } })
process.loadEnvFile(opciones.produccion ? '.env.produccion' : '.env.migracion')
const origen = process.env.DATABASE_URL_MIGRACION
if (!origen) throw new Error('Falta DATABASE_URL_MIGRACION.')

/** Corre una herramienta de Postgres 18. La clave va por el ambiente: no queda en la lista de procesos. */
const postgres = (url: string, args: string[], input?: Buffer) => {
  const u = new URL(url)
  const local = u.hostname === '127.0.0.1'
  return execFileSync(
    'docker',
    [
      ...['run', '--rm', '-i', '-e', 'PGPASSWORD', '-e', 'PGSSLMODE', '-e', 'PGSSLROOTCERT'],
      ...['postgres:18-alpine', args[0]!, '-h', local ? 'host.docker.internal' : u.hostname],
      ...['-p', u.port || '5432', '-U', u.username, '-d', u.pathname.slice(1), ...args.slice(1)],
    ],
    {
      input,
      maxBuffer: 2 ** 30,
      stdio: ['pipe', 'pipe', 'inherit'],
      env: {
        ...process.env,
        PGPASSWORD: decodeURIComponent(u.password),
        PGSSLMODE: local ? 'disable' : 'verify-full',
        PGSSLROOTCERT: local ? '' : 'system',
      },
    },
  )
}

/** Filas de cada tabla y una huella de su contenido. */
async function resumen(cliente: Client) {
  const { rows: tablas } = await cliente.query<{ t: string }>(
    `select format('%I.%I', schemaname, tablename) as t from pg_tables
     where schemaname in ('public', 'drizzle') order by 1`,
  )
  const r: Record<string, string> = {}
  for (const { t } of tablas) {
    const { rows } = await cliente.query<{ v: string }>(
      `select count(*) || ' filas, ' || coalesce(md5(string_agg(x::text, '|' order by x::text)), '') as v from ${t} x`,
    )
    r[t] = rows[0]!.v
  }
  return r
}

mkdirSync('copias', { recursive: true })
const momento = new Date().toISOString().slice(0, 16).replaceAll(':', '-')
const archivo = `copias/${opciones.produccion ? 'produccion' : 'desarrollo'}-${momento}.dump`

const viva = await conectar(origen)
// Sin zona fija, la misma fecha se escribe distinto en cada servidor.
await viva.query(`set timezone = 'UTC'`)
const antes = await resumen(viva)
writeFileSync(archivo, postgres(origen, ['pg_dump', '-Fc']), { mode: 0o600 })
const despues = await resumen(viva)
await viva.end()

const prueba = await postgresDesechable()
try {
  const admin = new Client({ connectionString: prueba.url('postgres', 'postgres') })
  await admin.connect()
  // Los trae Neon en toda base; la copia les nombra permisos.
  for (const rol of ['neon_superuser', 'cloud_admin', 'neondb_owner']) await admin.query(`create role ${rol}`)
  await admin.query('create database restaurada')
  await admin.end()
  const restaurada = prueba.url('postgres', 'restaurada')
  postgres(restaurada, ['pg_restore', '--exit-on-error'], readFileSync(archivo))

  // Con el rol de la aplicación: así también se comprueban los permisos.
  const app = new Client({ connectionString: prueba.url('mero_app', 'restaurada') })
  await app.connect()
  await app.query(`set timezone = 'UTC'`)
  const copia = await resumen(app)
  const visibles = (await app.query('select 1 from catalogo_publico')).rowCount
  await app.end()

  // Si alguien guardó mientras se copiaba, vale lo de antes o lo de después.
  const distintas = Object.keys(antes).filter((t) => ![antes[t], despues[t]].includes(copia[t]))
  if (distintas.length || Object.keys(copia).length !== Object.keys(antes).length)
    throw new Error(`La copia no es igual en: ${distintas.join(', ') || 'la lista de tablas'}`)
  console.log(
    `${archivo}: se restauró completa. ${Object.keys(copia).length} tablas, ${visibles} en catálogo.`,
  )
} finally {
  prueba.cerrar()
}
