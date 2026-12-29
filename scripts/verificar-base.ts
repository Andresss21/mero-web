// Falla si a la base le falta una migración. Corre antes de compilar en Vercel.
import { existsSync } from 'node:fs'
import { pendientes } from './base/migraciones'

if (!process.env.DATABASE_URL && existsSync('.env.local')) process.loadEnvFile('.env.local')
const url = process.env.DATABASE_URL
if (!url) throw new Error('Falta DATABASE_URL.')

const faltan = await pendientes(url)
if (faltan > 0) {
  console.error(`A la base le faltan ${faltan} migraciones. Ejecutá pnpm db:migrar antes de publicar.`)
  process.exitCode = 1
} else {
  console.log('Base al día.')
}
