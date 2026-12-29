import { globSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

const archivos = globSync('src/**/*.{ts,tsx}').map((ruta) => ({
  ruta: ruta.replaceAll('\\', '/'),
  texto: readFileSync(ruta, 'utf8'),
}))
const escrituras = (texto: string) =>
  [...texto.matchAll(/\b(?:tx|base)\s*\.\s*(?:insert|update|delete)\(\s*(\w+)/g)].map((m) => m[1]!)

test('cada tabla la escribe solo su módulo', () => {
  const dueno = new Map<string, string>()
  for (const { ruta, texto } of archivos) {
    const modulo = /^src\/modulos\/([^/]+)\/esquema\.ts$/.exec(ruta)?.[1]
    if (modulo) for (const m of texto.matchAll(/export const (\w+) = pgTable/g)) dueno.set(m[1]!, modulo)
  }
  expect(dueno.size).toBe(20)

  const halladas = archivos.flatMap(({ ruta, texto }) => escrituras(texto).map((tabla) => ({ ruta, tabla })))
  expect(halladas.length).toBeGreaterThan(0)
  expect(halladas.filter(({ ruta, tabla }) => !ruta.startsWith(`src/modulos/${dueno.get(tabla)}/`))).toEqual(
    [],
  )
})

test("un archivo con 'use server' solo exporta accion() o lectura()", () => {
  const publicos = archivos.filter(({ texto }) => /^\s*['"]use server['"]/m.test(texto))
  expect(publicos.length).toBeGreaterThan(0)
  for (const { ruta, texto } of publicos) {
    const exportados = texto.match(/^export .*/gm) ?? []
    expect(exportados.length, ruta).toBeGreaterThan(0)
    for (const linea of exportados) expect(linea, ruta).toMatch(/^export const \w+ = (accion|lectura)\(/)
  }
})
