import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { comparar, sinRegistrar, type Caja } from './comparar'

const diseno: Record<string, Record<string, Caja>> = JSON.parse(
  readFileSync(new URL('./inicio.json', import.meta.url), 'utf8'),
)

const portada = (page: Page) => page.getByRole('region', { name: 'Mero, componentes de PC por encargo' })
const mero = (page: Page) => portada(page).getByRole('button', { name: 'Saludar a Mero' })
const pausa = (page: Page) => portada(page).getByRole('button', { name: /el movimiento$/ })
const imagen = (page: Page) =>
  portada(page)
    .locator('picture img')
    .evaluate((i: HTMLImageElement) => i.currentSrc.split('/').at(-1))
const video = (page: Page, cual: string) => page.locator(`video[data-parte=${cual}]`)
const corre = (page: Page, cual: string) =>
  expect.poll(() => video(page, cual).evaluate((v: HTMLVideoElement) => !v.paused))

/** Abre el inicio y devuelve los videos que se piden. */
async function abrir(page: Page) {
  const videos: string[] = []
  page.on('request', (r) => {
    if (r.url().endsWith('.mp4')) videos.push(r.url().split('/').at(-1)!)
  })
  await sinRegistrar(page)
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  return videos
}
/** Encendida, con Mero sentado y el bucle andando. */
async function encendida(page: Page) {
  await expect(mero(page)).toBeVisible({ timeout: 12_000 })
  await corre(page, 'prende').toBe(true)
  await expect(video(page, 'prende')).toHaveCSS('opacity', '1')
}
/** Sin videos: la imagen de la PC armada, con Mero sentado y en pausa. */
async function quieta(page: Page, timeout = 5000) {
  await expect(mero(page)).toBeVisible({ timeout })
  await expect.poll(() => imagen(page)).toBe('prende.webp')
  await expect(portada(page).locator('picture')).toBeVisible()
  await expect(video(page, 'arma')).toBeHidden()
  await corre(page, 'prende').toBe(false)
  await expect(pausa(page)).toHaveAccessibleName('Reanudar el movimiento')
}

for (const [pantalla, esperado] of Object.entries(diseno))
  test(`como el diseño, ${pantalla} px`, async ({ page }) => {
    const [width, height] = pantalla.split('x').map(Number) as [number, number]
    await page.setViewportSize({ width, height })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const videos = await abrir(page)
    const p = portada(page)
    await comparar(esperado, {
      inicio: p,
      escena: p.locator('picture').locator('..'),
      mero: mero(page),
      titulo: p.getByRole('heading', { level: 1 }),
      texto: p.locator('p'),
      boton: p.getByRole('link', { name: 'Ver el catálogo' }),
      enlace: p.getByRole('link', { name: 'Destacados' }),
    })
    // Con movimiento reducido no hay videos que pedir ni que pausar.
    expect(await imagen(page)).toBe('prende.webp')
    await expect(pausa(page)).toBeHidden()
    expect(videos).toEqual([])
  })

test('se arma, Mero salta y se enciende; el bucle se pausa y se reanuda', async ({ page }) => {
  const videos = await abrir(page)
  await corre(page, 'arma').toBe(true)
  expect(await imagen(page)).toBe('arma.webp')
  await expect(mero(page)).toBeHidden()
  await expect(portada(page).locator('picture')).toBeHidden()
  await expect(page.locator('[data-parte=salto]')).toBeVisible()
  await encendida(page)
  await expect(page.locator('[data-parte=salto]')).toBeHidden()
  expect(videos.indexOf('arma.mp4')).toBeLessThan(videos.indexOf('prende.mp4'))

  await pausa(page).click()
  await corre(page, 'prende').toBe(false)
  await pausa(page).click()
  await corre(page, 'prende').toBe(true)
})

test('fuera de la vista el bucle se detiene, y al volver a la página no se arma otra vez', async ({
  page,
}) => {
  await abrir(page)
  await encendida(page)
  await page.evaluate(() => scrollTo(0, innerHeight * 1.5))
  await corre(page, 'prende').toBe(false)
  await page.evaluate(() => scrollTo(0, 0))
  await corre(page, 'prende').toBe(true)

  // Next.js deja la página anterior oculta, no la quita.
  for (let i = 0; i < 3; i++) {
    await portada(page).getByRole('link', { name: 'Ver el catálogo' }).click()
    await expect(page).toHaveURL(/\/catalogo$/)
    await expect
      .poll(() =>
        page.locator('video').evaluateAll((l: HTMLVideoElement[]) => l.filter((v) => !v.paused).length),
      )
      .toBe(0)
    await page.goBack()
    await encendida(page)
    await corre(page, 'arma').toBe(false)
    expect(await imagen(page)).toBe('prende.webp')
  }
  await expect(pausa(page)).toHaveAccessibleName('Pausar el movimiento')
})

test('pausar mientras se arma la deja lista, y al reanudar se enciende', async ({ page }) => {
  await abrir(page)
  await corre(page, 'arma').toBe(true)
  await pausa(page).click()
  await quieta(page)
  await pausa(page).click()
  await encendida(page)
})

test('si el navegador no deja reproducir, queda la imagen y el botón lo intenta de nuevo', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLMediaElement.prototype.play
    let tocada = false
    addEventListener('click', () => (tocada = true), true)
    HTMLMediaElement.prototype.play = function () {
      return tocada ? original.call(this) : Promise.reject(new DOMException('', 'NotAllowedError'))
    }
  })
  const videos = await abrir(page)
  await quieta(page)
  expect(videos).toEqual([])
  await pausa(page).click()
  await encendida(page)
})

test('con ahorro de datos no pide videos', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'connection', { value: { saveData: true }, configurable: true }),
  )
  const videos = await abrir(page)
  await quieta(page)
  expect(videos).toEqual([])
})

test('si el video no existe, queda la imagen', async ({ page }) => {
  await page.route('**/*.mp4', (r) => r.fulfill({ status: 404 }))
  await abrir(page)
  await quieta(page)
})

test('si el video no llega, a los 9 segundos queda la imagen', async ({ page }) => {
  await page.route('**/*.mp4', () => {})
  await abrir(page)
  await quieta(page, 12_000)
})

test.describe('sin JavaScript', () => {
  test.use({ javaScriptEnabled: false })
  test('se ve la PC armada, con Mero y los enlaces', async ({ page }) => {
    await page.goto('/')
    await expect(portada(page).locator('button').first()).toBeVisible()
    await expect(portada(page).locator('video').first()).toBeHidden()
    await expect(portada(page).getByRole('link', { name: 'Ver el catálogo' })).toBeVisible()
  })
})
