import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { COLORES } from '@/compartido/tipos/valores'

test('cada color de producto tiene su fondo', () => {
  const css = readFileSync('src/app/globals.css', 'utf8')
  for (const color of COLORES) expect(css).toContain(`--fondo-${color}:`)
})
