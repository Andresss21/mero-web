import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { comparar, sinRegistrar, type Caja } from './comparar'

const diseno: Record<string, Record<string, Caja>> = JSON.parse(
  readFileSync(new URL('./destacados.json', import.meta.url), 'utf8'),
)

const seccion = (page: Page) => page.getByRole('region', { name: 'Destacados de temporada' })
const tira = (page: Page) => seccion(page).locator('[data-parte=tira]')
const productos = (page: Page) => seccion(page).getByRole('article')
const cierre = (page: Page) => seccion(page).getByRole('link', { name: 'Todos nuestros productos' })
const x = (page: Page) => tira(page).evaluate((t) => t.getBoundingClientRect().x)
const recorrido = (page: Page) => tira(page).evaluate((t: HTMLElement) => t.offsetWidth - innerWidth)
const enPantalla = async (page: Page, n: number) =>
  expect
    .poll(async () => Math.round((await productos(page).nth(n).boundingBox())!.x))
    .toBeGreaterThanOrEqual(-1)

async function abrir(page: Page, ruta = '/') {
  await sinRegistrar(page)
  await page.goto(ruta)
  await page.evaluate(() => document.fonts.ready)
}
/** Lleva la página a una parte del recorrido, de 0 a 1. */
const avanzar = (page: Page, parte: number) =>
  seccion(page).evaluate((s, parte) => {
    const tira = s.querySelector<HTMLElement>('[data-parte=tira]')!
    scrollTo(0, s.getBoundingClientRect().top + scrollY + parte * (tira.offsetWidth - innerWidth))
  }, parte)

for (const [pantalla, esperado] of Object.entries(diseno))
  test(`como el diseño, ${pantalla} px`, async ({ page }) => {
    const [width, height] = pantalla.split('x').map(Number) as [number, number]
    await page.setViewportSize({ width, height })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await abrir(page)
    const apertura = tira(page).locator('> div')
    await comparar(
      esperado,
      {
        tira: tira(page),
        apertura,
        titulo: apertura.getByRole('heading'),
        texto: apertura.locator('p'),
        calcomania: apertura.locator('p + div'),
        producto: productos(page).nth(1),
        agregar: productos(page).nth(1).getByRole('button'),
        cierre: cierre(page),
        todos: cierre(page).getByRole('heading'),
        catalogo: cierre(page).getByText('Ver el catálogo'),
        grafica: cierre(page).locator('img'),
      },
      tira(page),
    )
  })

test('en computadora queda fija, avanza con el scroll y termina en el último panel', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 810 })
  await abrir(page)
  await avanzar(page, 0)
  await expect.poll(() => x(page)).toBeCloseTo(0, 0)
  const precio = productos(page).nth(2).locator('[data-pieza=precio]')
  const ancho = () => precio.evaluate((p) => parseFloat(getComputedStyle(p).fontStretch))

  await avanzar(page, 0.35)
  const antes = await ancho()
  await avanzar(page, 0.5)
  await expect.poll(() => x(page)).toBeCloseTo(-(await recorrido(page)) / 2, 0)
  expect((await tira(page).boundingBox())!.y).toBeCloseTo(0, 0)
  expect(await ancho()).toBeLessThan(antes)
  // Al detenerse, las fotos quedan derechas.
  await expect
    .poll(() =>
      productos(page)
        .locator('[data-pieza=foto]')
        .first()
        .evaluate((f) => {
          const m = new DOMMatrix(getComputedStyle(f).transform)
          return Math.abs(m.a * m.c + m.b * m.d)
        }),
    )
    .toBeLessThan(0.001)

  await avanzar(page, 1)
  await expect.poll(async () => (await x(page)) + (await recorrido(page))).toBeCloseTo(0, 0)
  // La sección termina justo al final del recorrido.
  expect(await seccion(page).evaluate((s) => s.getBoundingClientRect().bottom - innerHeight)).toBeCloseTo(
    0,
    0,
  )
  await cierre(page).click()
  await expect(page).toHaveURL(/\/catalogo$/)
})

test('las fotos se piden al empezar a bajar, no antes', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 810 })
  await abrir(page)
  const fotos = productos(page).locator('img')
  const cargadas = () => fotos.evaluateAll((l: HTMLImageElement[]) => l.filter((i) => i.naturalWidth).length)
  await page.waitForTimeout(500)
  expect(await cargadas()).toBe(0)
  await page.mouse.move(700, 400)
  await page.mouse.wheel(0, 200)
  await expect.poll(cargadas).toBe(await fotos.count())
})

test('con el teclado, la tira avanza hasta lo que recibe el foco, y vuelve', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 810 })
  await abrir(page)
  await page
    .getByRole('button', { name: /el movimiento$/ })
    .first()
    .focus()
  const total = await productos(page).count()
  for (let n = 0; n < total; n++) {
    await page.keyboard.press('Tab')
    await expect(productos(page).nth(n).getByRole('button')).toBeFocused()
    await enPantalla(page, n)
    await expect(productos(page).nth(n).getByRole('button')).toBeInViewport({ ratio: 0.99 })
    expect(Math.abs((await tira(page).boundingBox())!.y)).toBeLessThan(1)
  }
  await page.keyboard.press('Tab')
  await expect(cierre(page)).toBeFocused()
  await expect(cierre(page).getByText('Ver el catálogo')).toBeInViewport({ ratio: 0.99 })
  for (let n = total - 1; n >= 0; n--) {
    await page.keyboard.press('Shift+Tab')
    await expect(productos(page).nth(n).getByRole('button')).toBeInViewport({ ratio: 0.99 })
  }
})

test('al recargar o volver del catálogo, la tira sigue donde estaba', async ({ page }) => {
  const errores: string[] = []
  page.on('pageerror', (e) => errores.push(e.message))
  await page.setViewportSize({ width: 1440, height: 810 })
  await abrir(page)
  await avanzar(page, 1)
  await page.waitForTimeout(900)
  const final = -(await recorrido(page))
  await page.reload()
  await expect.poll(() => x(page)).toBeCloseTo(final, 0)
  for (let i = 0; i < 2; i++) {
    await cierre(page).click()
    await expect(page).toHaveURL(/\/catalogo$/)
    await expect(page.getByRole('heading', { name: 'Monitores' })).toBeVisible()
    await page.goBack()
    await expect.poll(() => x(page)).toBeCloseTo(final, 0)
  }
  expect(errores).toEqual([])
})

test('agregar desde un destacado lo pone en la caja', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 810 })
  await abrir(page)
  await avanzar(page, 0.12)
  const primero = productos(page).first()
  await primero.getByRole('button', { name: /^Agregar/ }).click()
  await expect(primero.locator('output')).toHaveText('1')
  await expect(page.getByRole('button', { name: 'Tu caja, 1 producto' })).toBeVisible()
})

test('en celular se desliza con el dedo y cada panel se detiene al centro', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await abrir(page)
  await avanzar(page, 0)
  const ventana = tira(page).locator('..')
  await ventana.evaluate((v) => v.scrollTo({ left: 300 }))
  await expect
    .poll(async () => {
      const r = (await productos(page).first().boundingBox())!
      return Math.abs(r.x + r.width / 2 - 195)
    })
    .toBeLessThan(2)
  // La sección mide una pantalla: no hay recorrido vertical de más.
  expect((await seccion(page).boundingBox())!.height).toBe(844)
  // Nada ensancha la página.
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
})

for (const caso of ['movimiento reducido', 'sin JavaScript'])
  test.describe(caso, () => {
    test.use({ javaScriptEnabled: caso !== 'sin JavaScript' })
    test('la tira se desliza y se llega al final', async ({ page }) => {
      if (caso !== 'sin JavaScript') await page.emulateMedia({ reducedMotion: 'reduce' })
      await page.setViewportSize({ width: 1440, height: 810 })
      await page.goto('/')
      expect((await seccion(page).boundingBox())!.height).toBe(810)
      await cierre(page).scrollIntoViewIfNeeded()
      await expect(cierre(page)).toBeInViewport({ ratio: 0.99 })
      await expect(tira(page).locator('img').first()).toHaveCSS('opacity', '1')
    })
  })

test('la calcomanía se pega en su lugar al verla, y queda la imagen', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 810 })
  await abrir(page)
  const imagen = tira(page).locator('> div img')
  await expect(imagen).toHaveCSS('opacity', '0')
  await avanzar(page, 0)
  const lienzo = () =>
    tira(page)
      .locator('canvas')
      .evaluate((c: HTMLCanvasElement) => {
        const [r, lugar] = [c, c.parentElement!].map((e) => e.getBoundingClientRect())
        const corrido = Math.max(Math.abs(r!.x - lugar!.x), Math.abs(r!.height - lugar!.height))
        return { dibuja: c.width > 0, enSuLugar: corrido < 1.5 }
      })
  await expect.poll(lienzo, { intervals: [50] }).toEqual({ dibuja: true, enSuLugar: true })
  await expect(imagen).toHaveCSS('opacity', '1')
  expect((await lienzo()).dibuja).toBe(false)
})

for (const [width, height] of [
  [1440, 810],
  [390, 844],
] as const) {
  test(`sin destacados queda solo el paso al catálogo, ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await abrir(page, '/muestra/catalogo?caso=sin-destacados')
    expect(await cierre(page).boundingBox()).toEqual({ x: 0, y: 0, width, height })
    expect((await seccion(page).boundingBox())!.height).toBe(height)
    await expect(seccion(page).getByRole('heading')).toHaveCount(1)
  })

  test(`con un solo destacado se llega al final, ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await abrir(page, '/muestra/catalogo?caso=un-destacado')
    await expect(productos(page)).toHaveCount(1)
    if (width > 860) await avanzar(page, 1)
    else await tira(page).evaluate((t) => t.parentElement!.scrollTo({ left: 9999 }))
    await expect
      .poll(async () => {
        const r = (await cierre(page).boundingBox())!
        return Math.round(r.x + r.width)
      })
      .toBe(width)
  })
}
