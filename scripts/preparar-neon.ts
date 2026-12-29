// pnpm neon:preparar
// Lee .env.neon, con la conexión de administrador de cada rama, y deja ambas listas:
// roles con claves nuevas, permisos y migraciones. Repetirlo cambia las claves y no toca los datos.
import { randomBytes } from 'node:crypto'
import { guardarEnv, leerEnv } from './base/archivo-env'
import { conectar, esLocal } from './base/conexion'
import { migrar, pendientes } from './base/migraciones'
import { permitirEnBase, prepararRoles } from './base/roles'

const neon = leerEnv('.env.neon')
const ramas = {
  desarrollo: { admin: neon.NEON_DESARROLLO, app: '.env.local', migracion: '.env.migracion' },
  produccion: { admin: neon.NEON_PRINCIPAL, app: '.env.produccion', migracion: '.env.produccion' },
}

/** Neon exige mayúsculas, minúsculas, números y símbolos. */
const claveNueva = () => `Mr1-${randomBytes(24).toString('base64url')}`

function direccion(admin: string, rol: string, clave: string, compartida: boolean) {
  const url = new URL(admin)
  url.username = rol
  url.password = clave
  url.search = ''
  if (!esLocal(admin)) {
    const [equipo, ...dominio] = url.hostname.replace('-pooler', '').split('.')
    url.hostname = [compartida ? `${equipo}-pooler` : equipo, ...dominio].join('.')
  }
  return url.href
}

for (const [rama, { admin, app, migracion }] of Object.entries(ramas)) {
  if (!admin) {
    console.log(`${rama}: falta su conexión en .env.neon, se omite.`)
    continue
  }
  const claves = { app: claveNueva(), migrador: claveNueva() }
  const paraApp = direccion(admin, 'mero_app', claves.app, true)
  const paraMigrar = direccion(admin, 'mero_migrador', claves.migrador, false)

  const cliente = await conectar(admin)
  try {
    await prepararRoles(cliente, claves)
    await permitirEnBase(cliente)
  } finally {
    await cliente.end()
  }
  guardarEnv(app, { DATABASE_URL: paraApp })
  guardarEnv(migracion, { DATABASE_URL_MIGRACION: paraMigrar })

  await migrar(paraMigrar)
  if ((await pendientes(paraApp)) > 0) throw new Error(`${rama}: quedaron migraciones sin aplicar.`)
  console.log(`${rama}: roles, permisos y migraciones listos. Conexión guardada en ${app}.`)
}
