// pnpm db:migrar [desarrollo|produccion]
import { existsSync } from 'node:fs'
import { migrar } from './base/migraciones'

const destino = process.argv[2] ?? 'desarrollo'
if (destino !== 'desarrollo' && destino !== 'produccion') throw new Error('Usá desarrollo o produccion.')
const archivo = destino === 'produccion' ? '.env.produccion' : '.env.migracion'
if (!existsSync(archivo)) throw new Error(`Falta ${archivo}. Lo crea pnpm neon:preparar.`)
process.loadEnvFile(archivo)

const url = process.env.DATABASE_URL_MIGRACION
if (!url) throw new Error(`Falta DATABASE_URL_MIGRACION en ${archivo}.`)
await migrar(url)
console.log(`Migraciones al día en ${destino}.`)
