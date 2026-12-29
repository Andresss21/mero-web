import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { parseEnv } from 'node:util'

/** Agrega o reemplaza variables sin tocar las demás. Nunca imprime valores. */
export function guardarEnv(archivo: string, valores: Record<string, string>) {
  const previos = existsSync(archivo) ? parseEnv(readFileSync(archivo, 'utf8')) : {}
  const texto = Object.entries({ ...previos, ...valores })
    .map(([nombre, valor]) => `${nombre}="${valor}"\n`)
    .join('')
  writeFileSync(archivo, texto, { mode: 0o600 })
}

export const leerEnv = (archivo: string): NodeJS.Dict<string> =>
  existsSync(archivo) ? parseEnv(readFileSync(archivo, 'utf8')) : {}
