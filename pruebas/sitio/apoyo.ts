import AxeBuilder from '@axe-core/playwright'
import { expect, type Browser, type Page } from '@playwright/test'

/** Una ventana nueva con la sesión que abrió `preparar.ts`. */
export async function abrirPanel(browser: Browser, ruta: string) {
  const contexto = await browser.newContext({
    baseURL: 'http://localhost:3100',
    storageState: JSON.parse(process.env.PRUEBA_SESION!),
  })
  const page = await contexto.newPage()
  await page.goto(ruta)
  return page
}

export async function esAccesible(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' ')}`)).toEqual([])
}

/** El último cambio, abajo. */
export const aviso = (page: Page) => page.getByRole('main').locator('..').getByRole('status').last()
export const boton = (page: Page, nombre: string) => page.getByRole('button', { name: nombre, exact: true })

/** Lo que muestra la página pública de un producto, o nada si no está. */
export async function enLaPagina(page: Page, nombre: string) {
  const publica = await page.context().newPage()
  await publica.goto('/')
  const textos = await publica.getByRole('listitem').filter({ hasText: nombre }).allTextContents()
  await publica.close()
  return textos.join()
}
