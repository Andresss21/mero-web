import { expect, test, type Browser, type Page } from '@playwright/test'
import { abrirPanel, aviso, boton, enLaPagina, esAccesible } from './apoyo'

const enLaRegla = (page: Page) => page.getByRole('region', { name: 'Productos con esta regla' })
const producto = (page: Page, nombre: string) =>
  page.getByRole('main').getByRole('button', { name: new RegExp(`^${nombre}`) })

/** Abre una regla nueva con dos productos que ninguna otra prueba usa, sin guardarla. */
async function preparar(browser: Browser, nombre: string) {
  const page = await abrirPanel(browser, '/panel')
  await page
    .getByRole('main')
    .getByRole('link', { name: /Reglas de precio/ })
    .click()
  await page.getByRole('link', { name: 'Crear regla' }).click()
  await expect(page.getByText('Falta: nombre, valor.')).toBeVisible()
  await expect(boton(page, 'Guardar regla')).toBeDisabled()
  await page.getByLabel('Nombre').fill(nombre)
  await page.getByRole('radio', { name: 'Monto fijo' }).check()
  await page.getByLabel('Monto ($)').fill('30')
  await page.getByRole('radio', { name: 'Exacta' }).check()
  await expect(page.getByText('$130.00')).toBeVisible()
  await page.getByLabel('Categoría').selectOption('Memoria y discos')
  await producto(page, 'Samsung 980 PRO').click()
  await producto(page, 'Corsair Vengeance').press('Space')
  await expect(page.getByText('2 precios cambian al guardar')).toBeVisible()
  return page
}

// Va primero: la siguiente deja estos productos con otro precio.
test('deshacer una regla nueva regresa los precios', async ({ browser }) => {
  const page = await preparar(browser, 'Regla que se deshace')
  const precio = await enLaPagina(page, 'Corsair Vengeance')
  await boton(page, 'Guardar regla').click()
  await expect(aviso(page)).toContainText('Se guardó la regla')
  expect(await enLaPagina(page, 'Corsair Vengeance')).not.toBe(precio)
  await boton(page, 'Deshacer').click()
  await expect(aviso(page)).toContainText('Se deshizo')
  expect(await enLaPagina(page, 'Corsair Vengeance')).toBe(precio)
})

test('crear, editar y eliminar una regla; los precios prometidos son los que se publican', async ({
  browser,
}) => {
  const page = await preparar(browser, 'Regla de prueba')
  // $89 de costo, $3 de envío y $30 de la regla.
  await expect(producto(page, 'Samsung 980 PRO')).toContainText('→ $122.00')
  await esAccesible(page)
  await boton(page, 'Guardar regla').click()
  await expect(page).toHaveURL('/panel/reglas')
  await expect(aviso(page)).toContainText('Se guardó la regla Regla de prueba. 2 precios cambiaron')
  const tarjeta = page.getByRole('main').getByRole('link', { name: /Regla de prueba/ })
  await expect(tarjeta).toContainText('$30.00 sobre el costo y el envío')
  await expect(tarjeta).toContainText('2 productos')
  await esAccesible(page)
  expect(await enLaPagina(page, 'Samsung 980 PRO')).toContain('$12200')

  // Un valor para cada producto: uno propio, y el otro sigue con el inicial.
  await tarjeta.click()
  await expect(page.getByText('Sin cambios')).toBeVisible()
  await page.getByRole('radio', { name: 'Distinto en cada producto' }).check()
  const propio = page.getByLabel(/^Valor de Samsung/)
  await propio.fill('x')
  await expect(page.getByText('Hay números por corregir.')).toBeVisible()
  await expect(propio).toHaveAttribute('aria-invalid', 'true')
  await propio.fill('40')
  await expect(page.getByText('1 precio cambia al guardar')).toBeVisible()
  await expect(enLaRegla(page)).toContainText('→ $132.00')
  await page.getByRole('button', { name: /^Quitar Corsair/ }).click()
  await expect(page.getByText('1 producto sale de la regla y conserva su precio.')).toBeVisible()
  await expect(producto(page, 'Corsair Vengeance')).toContainText('Sale de la regla')
  await esAccesible(page)
  await boton(page, 'Guardar regla').click()
  await expect(aviso(page)).toContainText('1 precio cambió')
  await expect(tarjeta).toContainText('1 producto')
  await page.reload()
  await tarjeta.click()
  await expect(propio).toHaveValue('40.00')

  // Al eliminarla, el producto conserva su precio.
  await boton(page, 'Eliminar regla').click()
  await expect(page).toHaveURL('/panel/reglas')
  await expect(aviso(page)).toContainText('Se eliminó la regla Regla de prueba')
  await expect(tarjeta).toHaveCount(0)
  expect(await enLaPagina(page, 'Samsung 980 PRO')).toContain('$13200')
  await boton(page, 'Deshacer').click()
  await expect(tarjeta).toContainText('1 producto')
})

test('dos personas editan la misma regla y nadie pierde lo escrito', async ({ browser }) => {
  const [una, otra] = await Promise.all([
    abrirPanel(browser, '/panel/reglas'),
    abrirPanel(browser, '/panel/reglas'),
  ])
  for (const page of [una, otra])
    await page
      .getByRole('main')
      .getByRole('link', { name: /Escondida/ })
      .first()
      .click()
  await una.getByLabel('Nombre').fill('Lo que escribió una')
  await otra.getByRole('switch', { name: 'Incluir el envío en el costo' }).click()
  await boton(otra, 'Guardar regla').click()
  await expect(aviso(otra)).toContainText('Se guardó la regla')

  await boton(una, 'Guardar regla').click()
  const dialogo = una.getByRole('dialog', { name: 'Otra persona guardó primero' })
  await expect(dialogo).toContainText('El cálculo: antes')
  await boton(una, 'Seguir con lo escrito').click()
  await expect(una.getByLabel('Nombre')).toHaveValue('Lo que escribió una')
  await una.getByRole('link', { name: 'Volver' }).click()
  await boton(una, 'Salir sin guardar').click()
  await expect(una).toHaveURL('/panel/reglas')
  await boton(otra, 'Deshacer').click()
  await expect(aviso(otra)).toContainText('Se deshizo')
})

test('en celular el editor cabe', async ({ browser }) => {
  const page = await abrirPanel(browser, '/panel/reglas')
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(page.getByRole('link', { name: 'Crear regla' })).toBeVisible()
  await page.getByRole('link', { name: 'Crear regla' }).click()
  await page.getByLabel('Nombre').fill('Celular')
  await page.getByRole('radio', { name: 'Distinto en cada producto' }).check()
  await page.getByLabel('Valor inicial (%)').fill('25')
  await producto(page, 'Logitech G910').click()
  await expect(page.getByLabel('Valor de Logitech G910')).toHaveAttribute('placeholder', '25')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  await page.setViewportSize({ width: 390, height: 5000 })
  await esAccesible(page)
})
