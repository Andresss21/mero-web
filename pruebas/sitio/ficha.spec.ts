import { expect, test, type Browser, type Page } from '@playwright/test'
import { abrirPanel, aviso, boton, enLaPagina, esAccesible } from './apoyo'

async function abrirFicha(browser: Browser, nombre: string) {
  const page = await abrirPanel(browser, '/panel/pagina')
  await page.getByLabel('Buscar').fill(nombre)
  await page
    .getByRole('region', { name: 'Resultados' })
    .getByRole('link', { name: new RegExp(nombre) })
    .click()
  await expect(page.getByLabel('Nombre')).toHaveValue(new RegExp(nombre))
  return page
}
const paso = (page: Page, nombre: string) =>
  page.getByRole('navigation', { name: 'Pasos' }).getByRole('button', { name: nombre }).click()
const vista = (page: Page) => page.getByRole('complementary').getByRole('article')

test('editar: la vista previa muestra lo escrito, llega a la página, se conserva y se deshace', async ({
  browser,
}) => {
  const page = await abrirFicha(browser, 'Logitech G910')
  await expect(boton(page, 'Guardar y publicar')).toBeDisabled()
  await page.getByLabel('Marca').fill('Marca de prueba')
  await expect(page.getByText('Se creará la marca Marca de prueba.')).toBeVisible()
  await page.getByLabel('Descripción').fill('Teclado para la prueba.')
  await esAccesible(page)

  await paso(page, 'Precio')
  await page.getByText('Precio directo').click()
  // Parte del precio que tenía.
  await expect(page.getByLabel('Precio de venta ($)')).toHaveValue('99.95')
  await page.getByLabel('Precio de venta ($)').fill('88,5')
  await page.getByLabel('Descuento ($)').fill('20')
  await expect(page.getByText('El precio final queda por debajo del costo ($76.50).')).toBeVisible()
  await expect(vista(page)).toContainText('$68')
  await esAccesible(page)

  await paso(page, 'Lugar')
  const puesto = page.getByRole('button', { name: /^Puesto 2/ })
  await expect(puesto).toHaveAccessibleName('Puesto 2, reemplaza a MSI Pro MP251')
  await puesto.click()
  await expect(page.getByText('Reemplaza a MSI Pro MP251, que sigue en el catálogo.')).toBeVisible()
  await page.getByRole('radio', { name: 'Rosa' }).check()
  await esAccesible(page)
  await page.getByText('Caja', { exact: true }).click()
  await page.getByLabel('Tamaño dentro de la caja').press('ArrowRight')
  await page.getByText('Catálogo', { exact: true }).click()
  const previa = await vista(page).innerText()

  await boton(page, 'Guardar y publicar').click()
  await expect(page).toHaveURL('/panel/pagina')
  await expect(aviso(page)).toContainText('Se guardó Logitech G910')
  const publicado = await enLaPagina(page, 'Logitech G910')
  for (const texto of ['$68', '-$20.00', 'Teclado para la prueba.']) {
    expect(previa).toContain(texto)
    expect(publicado).toContain(texto)
  }

  // Otra ventana lo lee de la base, no de lo que quedó en pantalla.
  const otra = await abrirFicha(browser, 'Logitech G910')
  await expect(otra.getByLabel('Marca')).toHaveValue('Marca de prueba')
  await paso(otra, 'Precio')
  await expect(otra.getByLabel('Precio de venta ($)')).toHaveValue('88.50')
  await paso(otra, 'Lugar')
  await expect(otra.getByRole('button', { name: 'Puesto 2', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  await boton(page, 'Deshacer').click()
  await expect(aviso(page)).toContainText('Se deshizo')
  expect(await enLaPagina(page, 'Logitech G910')).toContain('$99')
})

test('incompleto: se guarda fuera, y un error del servidor abre su paso', async ({ browser }) => {
  const page = await abrirPanel(browser, '/panel/producto/nuevo')
  await expect(page.getByText('Falta: nombre, categoría, foto, precio.')).toBeVisible()
  await expect(boton(page, 'Guardar fuera del catálogo')).toBeDisabled()
  await page.getByLabel('Nombre').fill('Producto a medias')
  await boton(page, 'Siguiente').click()
  await page.getByLabel('Categoría').selectOption('Monitores')
  await boton(page, 'Siguiente').click()

  await page.getByLabel('Descuento ($)').fill('abc')
  await expect(page.getByText('Hay números por corregir.')).toBeVisible()
  await expect(boton(page, 'Guardar fuera del catálogo')).toBeDisabled()
  // Un descuento sin precio lo rechaza el servidor.
  await page.getByLabel('Descuento ($)').fill('5')
  await paso(page, 'Lugar')
  await expect(boton(page, 'Guardar y publicar')).toBeDisabled()
  await boton(page, 'Guardar fuera del catálogo').click()
  await expect(page.getByText('Debe ser menor que el precio.')).toBeVisible()
  await expect(page.getByLabel('Descuento ($)')).toBeFocused()

  await boton(page, 'Quitar descuento').click()
  await boton(page, 'Guardar fuera del catálogo').click()
  await expect(page).toHaveURL('/panel/pagina')
  await expect(aviso(page)).toContainText('Se agregó Producto a medias')
  expect(await enLaPagina(page, 'Producto a medias')).toBe('')

  // Desde Rotar se llega a completarlo. Con precio, solo le falta la foto.
  await page.goto('/panel/rotar')
  await page.getByRole('link', { name: /Producto a medias/ }).click()
  await paso(page, 'Precio')
  await page.getByLabel('Precio de venta ($)').fill('50')
  await expect(page.getByText('Cambios sin guardar')).toBeVisible()
  await paso(page, 'Lugar')
  await page.getByRole('switch', { name: 'En catálogo' }).click()
  await expect(page.getByText('Falta: foto.')).toBeVisible()
  await boton(page, 'Guardar fuera del catálogo').click()
  await expect(aviso(page)).toContainText('Se guardó Producto a medias')
})

test('dos personas editan el mismo producto y nadie pierde lo escrito', async ({ browser }) => {
  const [una, otra] = await Promise.all([
    abrirFicha(browser, 'TP-Link Archer BE9700'),
    abrirFicha(browser, 'TP-Link Archer BE9700'),
  ])
  await una.getByLabel('Descripción').fill('Lo que escribió una.')
  await otra.getByLabel('Nombre').fill('Archer nuevo')
  await boton(otra, 'Guardar y publicar').click()
  await expect(aviso(otra)).toContainText('Se guardó')

  await boton(una, 'Guardar y publicar').click()
  const dialogo = una.getByRole('dialog', { name: 'Otra persona guardó primero' })
  await expect(dialogo).toContainText('El nombre: antes TP-Link Archer BE9700, ahora Archer nuevo.')
  await boton(una, 'Seguir con lo escrito').click()
  await expect(una.getByLabel('Nombre')).toHaveValue('Archer nuevo')
  await expect(una.getByLabel('Descripción')).toHaveValue('Lo que escribió una.')
  await boton(una, 'Guardar y publicar').click()
  await expect(aviso(una)).toContainText('Se guardó Archer nuevo')
  expect(await enLaPagina(una, 'Archer nuevo')).toContain('Lo que escribió una.')
})

test('con el inventario apagado, ninguna pantalla lo menciona salvo Ajustes', async ({ browser }) => {
  const page = await abrirFicha(browser, 'Acer ED320QR')
  const mencion = /unidades|inventario/i
  const cuerpo = page.locator('body')
  for (const nombre of ['Foto', 'Datos', 'Precio', 'Lugar']) {
    await paso(page, nombre)
    await expect(cuerpo).not.toHaveText(mencion)
  }
  for (const ruta of [
    '',
    '/pagina',
    '/rotar',
    '/descuentos',
    '/reglas',
    '/reglas/nueva',
    '/metricas',
    '/producto/nuevo',
  ]) {
    await page.goto(`/panel${ruta}`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(cuerpo).not.toHaveText(mencion)
  }
  await page.goto('/panel/ajustes')
  await page.getByRole('switch').click()
  await expect(aviso(page)).toContainText(/inventario/i)
  await page.goto('/panel/producto/nuevo')
  await paso(page, 'Datos')
  await page.getByLabel('Unidades disponibles').fill('2.5')
  await expect(page.getByText('Se escribe un número entero, como 4.')).toBeVisible()
  await page.goto('/panel/ajustes')
  await page.getByRole('switch').click()
  await expect(page.getByRole('switch')).toHaveAttribute('aria-checked', 'false')
})

test('en celular la ficha cabe y Atrás pregunta antes de perder lo escrito', async ({ browser }) => {
  const page = await abrirFicha(browser, 'Acer ED320QR')
  await page.setViewportSize({ width: 390, height: 3000 })
  for (const nombre of ['Foto', 'Datos', 'Precio', 'Lugar']) {
    await paso(page, nombre)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
    await esAccesible(page)
  }
  await paso(page, 'Datos')
  await page.getByLabel('Nombre').fill('Sin guardar')
  await page.evaluate(() => history.back())
  await boton(page, 'Seguir editando').click()
  await expect(page.getByLabel('Nombre')).toHaveValue('Sin guardar')
  await page.getByRole('link', { name: 'Volver' }).click()
  await boton(page, 'Salir sin guardar').click()
  await expect(page).toHaveURL('/panel/pagina')
  await expect(
    page.getByRole('region', { name: 'Resultados' }).getByRole('link', { name: /Acer ED320QR/ }),
  ).toBeVisible()
})
