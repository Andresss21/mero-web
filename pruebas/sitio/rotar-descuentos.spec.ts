import { expect, test, type Page } from '@playwright/test'
import { abrirPanel, aviso, boton, esAccesible } from './apoyo'

const producto = (page: Page, nombre: string) =>
  page.getByRole('main').getByRole('button', { name: new RegExp(nombre) })

/** Lo que muestra la página pública de un producto, o nada si no está. */
async function enLaPagina(page: Page, nombre: string) {
  const publica = await page.context().newPage()
  await publica.goto('/')
  const textos = await publica.getByRole('listitem').filter({ hasText: nombre }).allTextContents()
  await publica.close()
  return textos.join()
}

test('rotar: salen dos destacados, una categoría queda vacía, entra otro y se deshace', async ({
  browser,
}) => {
  const page = await abrirPanel(browser, '/panel')
  await page
    .getByRole('main')
    .getByRole('link', { name: /Rotar el catálogo/ })
    .click()
  await producto(page, 'Acer ED320QR').click()
  await producto(page, 'MSI Pro MP251').press('Space')

  // Lo marcado sigue contando aunque el filtro lo esconda.
  await page.getByLabel('Buscar').fill('kolink')
  await expect(producto(page, 'Acer ED320QR')).toHaveCount(0)
  await producto(page, 'Kolink Observatory').click()
  await page.getByLabel('Buscar').fill('')
  await page.getByLabel('Categoría').selectOption('Monitores')
  await expect(producto(page, 'Acer ED320QR')).toHaveAttribute('aria-pressed', 'true')
  await expect(producto(page, 'Logitech')).toHaveCount(0)
  await page.getByLabel('Categoría').selectOption('')

  await expect(page.getByText('Salen 2, entran 1')).toBeVisible()
  await expect(page.getByText('Quedan libres los puestos 1 y 2 de la portada.')).toBeVisible()
  await expect(page.getByText('Monitores queda sin productos.')).toBeVisible()
  // Lo incompleto se ve, pero no se puede marcar.
  await expect(page.getByText('Falta: foto, precio')).toBeVisible()
  await expect(producto(page, 'Escondido Incompleto')).toHaveCount(0)
  await esAccesible(page)

  await boton(page, 'Ver cómo queda').click()
  const vista = page.getByRole('dialog', { name: 'Cómo queda el catálogo' })
  await expect(vista).toContainText('Queda sin productos.')
  await expect(vista.getByRole('article')).toHaveCount(1)
  await expect(vista.getByRole('article')).toContainText('Kolink Observatory RGB')
  await esAccesible(page)
  await page.keyboard.press('Escape')

  await boton(page, 'Aplicar rotación').click()
  await expect(page).toHaveURL('/panel')
  await expect(aviso(page)).toHaveText('Rotación: 1 entró, 2 salieron')
  expect(await enLaPagina(page, 'Acer ED320QR')).toBe('')
  expect(await enLaPagina(page, 'Kolink Observatory')).not.toBe('')

  await boton(page, 'Deshacer').click()
  await expect(aviso(page)).toContainText('Se deshizo')
  expect(await enLaPagina(page, 'Acer ED320QR')).toContain('$279.95')
  expect(await enLaPagina(page, 'Kolink Observatory')).toBe('')

  // La rotación ya aplicada no deja marcas ni pregunta al salir.
  await page.getByRole('link', { name: 'Rotar el catálogo' }).first().click()
  await expect(page.getByText('Sin cambios marcados')).toBeVisible()
  await producto(page, 'Acer ED320QR').click()
  await page.getByRole('link', { name: 'Inicio', exact: true }).click()
  await boton(page, 'Salir sin guardar').click()
  await expect(page).toHaveURL('/panel')
})

test('rotar: si otra persona ya movió uno, se avisa y no vuelve a moverse', async ({ browser }) => {
  const [una, otra] = await Promise.all([
    abrirPanel(browser, '/panel/rotar'),
    abrirPanel(browser, '/panel/rotar'),
  ])
  await producto(una, 'Logitech G305').click()
  await producto(una, 'Logitech G910').click()
  await producto(otra, 'Logitech G305').click()
  await boton(otra, 'Aplicar rotación').click()
  await expect(otra).toHaveURL('/panel')

  await boton(una, 'Aplicar rotación').click()
  await expect(una.getByText(/Otra persona cambió «.*G305»/)).toBeVisible()
  await expect(una.getByText('Salen 1, entran 0')).toBeVisible()
  await boton(otra, 'Deshacer').click()
  await expect(aviso(otra)).toContainText('Se deshizo')
})

test('descontar varios: acepta coma, avisa bajo el costo, omite el que quedaría gratis y se quita', async ({
  browser,
}) => {
  const page = await abrirPanel(browser, '/panel/descuentos')
  const aplicar = boton(page, 'Aplicar descuento')
  await producto(page, 'Logitech G305').click()
  await producto(page, 'Logitech G910').click()
  await expect(aplicar).toBeDisabled()
  const valor = page.getByLabel('Descuento ($)')
  await valor.fill('50.123')
  await expect(page.getByText('Se escribe solo el número, como 89.95.')).toBeVisible()
  await valor.fill('50,00')
  await expect(producto(page, 'Logitech G305')).toContainText('$44.95 → no se aplica')
  await expect(producto(page, 'Logitech G910')).toContainText('$99.95 → $49.95')
  await expect(producto(page, 'Logitech G910')).toContainText('Bajo el costo')
  await esAccesible(page)

  const termina = page.getByLabel('Termina el (opcional)')
  await termina.fill('2020-01-01T10:00')
  await aplicar.click()
  await expect(page.getByText('La fecha ya pasó.')).toBeVisible()
  await expect(termina).toHaveAttribute('aria-invalid', 'true')
  await termina.fill('2099-01-01T10:00')
  await aplicar.click()
  await expect(page).toHaveURL('/panel')
  await expect(aviso(page)).toHaveText('Descuento en 1 producto. Se omitió 1')
  expect(await enLaPagina(page, 'Logitech G910')).toContain('$49.95')

  await page.goto('/panel/descuentos')
  await expect(producto(page, 'Logitech G910')).toContainText('Hasta el 1 ene, 10:00 a. m.')
  await page.getByText('Porcentaje').click()
  await page.getByLabel('Descuento (%)').fill('10')
  await producto(page, 'Logitech G910').click()
  await expect(producto(page, 'Logitech G910')).toContainText('$99.95 → $89.95')
  await boton(page, 'Quitar descuento').click()
  await expect(aviso(page)).toHaveText('Se quitó el descuento a 1 producto')
  expect(await enLaPagina(page, 'Logitech G910')).toContain('$99.95')
})

test('en celular, la barra de acción queda encima del aviso y de la navegación', async ({ browser }) => {
  const page = await abrirPanel(browser, '/panel/ajustes')
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByRole('switch').click()
  await boton(page, 'Menú').click()
  await page.getByRole('dialog').getByRole('link', { name: 'Descuentos' }).click()
  await producto(page, 'Logitech G305').click()
  const cajas = await Promise.all(
    [boton(page, 'Aplicar descuento'), boton(page, 'Deshacer'), boton(page, 'Menú')].map((b) =>
      b.boundingBox(),
    ),
  )
  const [aplicar, deshacer, menu] = cajas.map((c) => c!)
  expect(aplicar!.y + aplicar!.height).toBeLessThanOrEqual(deshacer!.y)
  expect(deshacer!.y + deshacer!.height).toBeLessThanOrEqual(menu!.y)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  // Con todo a la vista: una fila a medio tapar por la barra fija cuenta como un botón chico.
  await page.setViewportSize({ width: 390, height: 3000 })
  await esAccesible(page)
  await boton(page, 'Deshacer').click()
  await expect(aviso(page)).toContainText('Se deshizo')
})
