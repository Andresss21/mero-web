import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { sinRegistrar } from './comparar'

const PAGINAS = ['/', '/catalogo', '/no-existe']

async function abrir(page: Page, direccion: string) {
  await sinRegistrar(page)
  await page.goto(direccion)
  await page.evaluate(() => document.fonts.ready)
}

for (const width of [1440, 390])
  for (const direccion of PAGINAS)
    test(`${direccion} cumple las reglas de accesibilidad, ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await abrir(page, direccion)
      const { violations } = await new AxeBuilder({ page }).exclude('nextjs-portal').analyze()
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' ')}`)).toEqual([])
    })

for (const [width, reducedMotion] of [
  [1440, 'no-preference'],
  [390, 'no-preference'],
  [390, 'reduce'],
] as const)
  for (const direccion of PAGINAS)
    test(`${direccion} con Tab: lo enfocado siempre se ve, ${width} px, ${reducedMotion}`, async ({
      page,
    }) => {
      test.slow()
      await page.setViewportSize({ width, height: 844 })
      await page.emulateMedia({ reducedMotion })
      await abrir(page, direccion)
      await page.waitForLoadState('networkidle')
      let pasos = 0
      for (; pasos < 90; pasos++) {
        await page.keyboard.press('Tab')
        const enfocado = page.locator(':focus')
        const fuera = await page.evaluate(() => document.activeElement!.matches('body, nextjs-portal'))
        // Las herramientas de desarrollo pueden recibir los primeros Tab.
        if (fuera && pasos < 2) continue
        if (fuera) break
        await expect
          .poll(
            () =>
              enfocado.evaluate((e) => {
                const r = e.getBoundingClientRect()
                const [x, y] = [r.left + r.width / 2, r.top + r.height / 2]
                const encima = document.elementFromPoint(x, y)
                return encima && (e.contains(encima) || encima.contains(e)) ? '' : e.outerHTML.slice(0, 120)
              }),
            { timeout: 3000 },
          )
          .toBe('')
      }
      expect(pasos).toBeGreaterThan(5)
      expect(pasos).toBeLessThan(90)
    })

test('una dirección que no existe responde 404, en español y con la página alrededor', async ({ page }) => {
  await sinRegistrar(page)
  expect((await page.goto('/no-existe'))!.status()).toBe(404)
  await expect(page).toHaveTitle('No existe | Mero')
  await expect(page.getByRole('heading', { level: 1, name: 'Esta página no existe' })).toBeVisible()
  await page.getByRole('main').getByRole('link', { name: 'Ver el catálogo' }).click()
  await expect(page).toHaveURL('/catalogo')
})

test('al cambiar de categoría las tarjetas entran una tras otra y quedan en su lugar', async ({ page }) => {
  await abrir(page, '/catalogo')
  const tarjetas = page.locator('[data-parte=fila] > *')
  // Anota la opacidad de cada tarjeta en cada cuadro.
  await page.evaluate(() => {
    const w = window as unknown as { cuadros: number[][] }
    w.cuadros = []
    const mirar = () => {
      const fila = [...document.querySelectorAll('[data-parte=fila] > *')]
      w.cuadros.push(fila.map((t) => Number(getComputedStyle(t).opacity)))
      requestAnimationFrame(mirar)
    }
    mirar()
  })
  const boton = page.getByRole('group', { name: 'Categorías' }).getByRole('button', { name: /^Monitores/ })
  await boton.click()
  await expect(page).toHaveURL('/catalogo#monitores')
  await expect
    .poll(() =>
      tarjetas.evaluateAll((l) => l.filter((t) => t.getAttribute('style')?.includes('opacity')).length),
    )
    .toBe(0)
  const cuadros = await page.evaluate(() => (window as unknown as { cuadros: number[][] }).cuadros)
  expect(cuadros.some(([primera, segunda]) => primera! > segunda! && segunda! < 1)).toBe(true)
  // Sin un cuadro en que se vean puestas antes de entrar.
  const cambio = cuadros.findIndex((c) => c.length <= 4)
  expect(cuadros[cambio]!.at(-1)).toBeLessThan(0.5)
  expect(await tarjetas.evaluateAll((l) => l.map((t) => getComputedStyle(t).transform))).toEqual(
    Array(await tarjetas.count()).fill('none'),
  )
})

test('con movimiento reducido las tarjetas no entran animadas', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await abrir(page, '/catalogo')
  await page
    .getByRole('group', { name: 'Categorías' })
    .getByRole('button', { name: /^Monitores/ })
    .click()
  await expect(page).toHaveURL('/catalogo#monitores')
  expect(await page.locator('[data-parte=fila] > *[style*=opacity]').count()).toBe(0)
})
