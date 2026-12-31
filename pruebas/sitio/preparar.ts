import { execFileSync, spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { setTimeout as esperar } from 'node:timers/promises'
import { Client } from 'pg'
import { postgresDesechable } from '../postgres'

const SITIO = 'http://localhost:3100'
const next = 'node_modules/next/dist/bin/next'

/** Compila el sitio con una base desechable y lo sirve en otro puerto. */
export default async function preparar() {
  const pg = await postgresDesechable()
  let servidor: ReturnType<typeof spawn> | undefined
  const cerrar = () => {
    servidor?.kill()
    pg.cerrar()
  }
  try {
    // Estas mandan sobre los archivos .env: nada de esto llega a Neon.
    const env = {
      ...process.env,
      DATABASE_URL: pg.url('mero_app', 'plantilla'),
      DATABASE_URL_MIGRACION: pg.url('mero_migrador', 'plantilla'),
      BETTER_AUTH_SECRETS: `1:${randomBytes(32).toString('base64url')}`,
      BETTER_AUTH_URL: SITIO,
      NEXT_PUBLIC_WHATSAPP: '50370000000',
      EXIGIR_SEGUNDO_FACTOR: 'no',
    }
    const correr = (...args: string[]) => execFileSync(process.execPath, args, { env, encoding: 'utf8' })
    const conTsx = (...args: string[]) =>
      correr('node_modules/tsx/dist/cli.mjs', '--conditions=react-server', ...args)

    conTsx('scripts/datos-ejemplo.ts')
    const sql = new Client({ connectionString: pg.url('postgres', 'plantilla') })
    await sql.connect()
    // Valores que no aparecen en ninguna otra parte: si salen, hay una fuga.
    await sql.query(`
      update reglas_precio set nombre = 'Escondida ' || nombre;
      update productos set nombre = 'Escondido ' || nombre where not en_catalogo;
      update producto_costos set costo_centavos = 7313731, envio_centavos = 7313732 where regla_id is null;
      insert into existencias (producto_id, unidades) select id, 7313734 from productos;
    `)
    await sql.end()

    const invitar = (quien: string) =>
      /https?:\S+/.exec(conTsx('scripts/usuario.ts', 'invitar', `${quien}@mero.test`, quien))![0]
    process.env.PRUEBA_INVITACION = invitar('prueba')
    process.env.PRUEBA_INVITACION_PANEL = invitar('panel')
    process.env.PRUEBA_SECRETOS = [pg.clave, env.BETTER_AUTH_SECRETS.slice(2)].join()

    correr(next, 'build')
    servidor = spawn(process.execPath, [next, 'start', '-p', '3100'], { env, stdio: 'ignore' })
    for (let intento = 0; ; intento++) {
      if (servidor.exitCode !== null) throw new Error('El sitio no arrancó. ¿Está ocupado el puerto 3100?')
      if (await fetch(SITIO).catch(() => null)) break
      if (intento > 100) throw new Error('El sitio no respondió en 20 segundos.')
      await esperar(200)
    }
  } catch (error) {
    cerrar()
    throw error
  }
  return cerrar
}
