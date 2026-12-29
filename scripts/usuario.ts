// pnpm usuario:invitar correo "Nombre" [--produccion]
// pnpm usuario:quitar correo [--sin-nombre] [--produccion]
// pnpm usuario:reiniciar-factor correo [--produccion]
import { existsSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { conectar } from './base/conexion'

const { values: opciones, positionals } = parseArgs({
  allowPositionals: true,
  options: { produccion: { type: 'boolean' }, 'sin-nombre': { type: 'boolean' } },
})
const [orden, correo, nombre] = positionals.map((p) => p.trim())
if (!correo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) throw new Error('Falta un correo válido.')

const archivos = opciones.produccion ? ['.env.produccion'] : ['.env.local', '.env.migracion']
for (const archivo of archivos) if (existsSync(archivo)) process.loadEnvFile(archivo)

// Después de cargar las variables: el módulo las lee al importarse.
const { invitar, quitar, reiniciarFactor } = await import('../src/modulos/acceso/personas')

if (orden === 'invitar') {
  if (!nombre) throw new Error('Falta el nombre, entre comillas.')
  console.log(`Enlace de un solo uso, válido 48 horas:\n${await invitar(correo, nombre)}`)
} else if (orden === 'quitar') {
  if (opciones['sin-nombre']) {
    // El historial solo lo puede editar el dueño de las tablas.
    const url = process.env.DATABASE_URL_MIGRACION
    if (!url) throw new Error('Falta DATABASE_URL_MIGRACION.')
    const migrador = await conectar(url)
    await migrador.query(
      `update cambios set actor_nombre = 'Persona quitada'
       where usuario_id = (select id from "user" where email = $1)`,
      [correo.toLowerCase()],
    )
    await migrador.end()
  }
  await quitar(correo)
  console.log('Persona quitada. Sus sesiones quedaron cerradas.')
} else if (orden === 'reiniciar-factor') {
  await reiniciarFactor(correo)
  console.log('Segundo factor quitado. Sus sesiones quedaron cerradas.')
} else throw new Error('Usá invitar, quitar o reiniciar-factor.')
process.exit()
