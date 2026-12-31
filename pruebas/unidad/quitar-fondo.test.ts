import { globSync } from 'node:fs'
import sharp from 'sharp'
import { expect, test } from 'vitest'
import { limites, quitarFondo } from '@/componentes/panel/foto/quitar-fondo'

/** Las fotos de ejemplo ya tienen el recorte correcto: se les pone un fondo y se compara lo que queda. */
const FOTOS = await Promise.all(
  globSync('public/ejemplo/*-640.webp').map((ruta) =>
    sharp(ruta)
      .resize({ width: 400, height: 400, fit: 'inside' })
      .extend({ top: 30, bottom: 30, left: 30, right: 30, background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true }),
  ),
)

type Fondo = (x: number, y: number, alto: number) => [number, number, number]
/** Siempre los mismos valores. */
const ruido = (x: number, y: number) => ((x * 73 + y * 151 + ((x * y) % 97) * 31) % 100) / 100 - 0.5

function probar(fondo: Fondo) {
  const conteo = { limpia: 0, quitada: 0, entera: 0, bien: 0 }
  for (const { data, info } of FOTOS) {
    const { width, height } = info
    const pixeles = new Uint8ClampedArray(data)
    for (let i = 0; i < width * height; i++) {
      const alfa = data[i * 4 + 3]! / 255
      const color = fondo(i % width, Math.floor(i / width), height)
      for (let c = 0; c < 3; c++) pixeles[i * 4 + c] = data[i * 4 + c]! * alfa + color[c]! * (1 - alfa)
      pixeles[i * 4 + 3] = 255
    }
    const resultado = quitarFondo(pixeles, width, height)
    conteo[resultado]++
    let [producto, perdido, vacio, sobrante] = [0, 0, 0, 0]
    for (let i = 3; i < data.length; i += 4) {
      if (data[i]! > 250) {
        producto++
        if (pixeles[i]! < 128) perdido++
      } else if (data[i]! < 5) {
        vacio++
        if (pixeles[i]! > 128) sobrante++
      }
    }
    if (resultado === 'quitada' && perdido < producto * 0.02 && sobrante < vacio * 0.05) conteo.bien++
  }
  return conteo
}

test('hay fotos para probar', () => expect(FOTOS).toHaveLength(17))

test('un fondo claro se quita, salvo en productos blancos', () => {
  expect(probar(() => [255, 255, 255]).bien).toBeGreaterThanOrEqual(14)
  expect(
    probar((x, y) => {
      const n = ruido(x, y) * 10
      return [236 + n, 236 + n, 238 + n]
    }).bien,
  ).toBeGreaterThanOrEqual(14)
})

test('un fondo oscuro se quita cuando el producto no se confunde con él', () => {
  expect(probar(() => [40, 42, 46]).bien).toBeGreaterThanOrEqual(7)
})

test('un degradado o una mesa no se intentan', () => {
  expect(
    probar((_, y, alto) => {
      const v = 250 - (45 * y) / alto
      return [v, v, v]
    }),
  ).toMatchObject({ quitada: 0, entera: 17 })
  expect(
    probar((x, y) => {
      const n = ruido(x, y) * 90
      return [140 + n + (x % 97), 120 + n, 90 + n + (y % 61)]
    }),
  ).toMatchObject({ quitada: 0, entera: 17 })
})

test('una foto que ya venía sin fondo no se toca, y se recorta a lo visible', () => {
  for (const { data, info } of FOTOS) {
    const pixeles = new Uint8ClampedArray(data)
    expect(quitarFondo(pixeles, info.width, info.height)).toBe('limpia')
    expect(Buffer.from(pixeles).equals(data)).toBe(true)
  }
  const pixeles = new Uint8ClampedArray(5 * 4 * 4)
  for (const i of [6, 13]) pixeles[i * 4 + 3] = 255
  expect(limites(pixeles, 5, 4)).toEqual({ x: 1, y: 1, ancho: 3, alto: 2 })
  expect(limites(new Uint8ClampedArray(16), 2, 2)).toEqual({ x: 0, y: 0, ancho: 2, alto: 2 })
})
