import { expect, test, type Locator, type Page } from '@playwright/test'
import { abrirPanel, aviso, boton, esAccesible } from './apoyo'

const parte = (page: Page, nombre: string) => page.getByRole('region', { name: nombre, exact: true })
/** Los productos de la portada o de una categoría, en orden. Un puesto libre no aparece. */
async function orden(donde: Locator) {
  const tarjetas = donde.getByRole('link', { name: /^Editar / })
  await expect(tarjetas.first()).toBeVisible()
  return tarjetas.evaluateAll((l) => l.map((a) => a.getAttribute('aria-label')!.replace('Editar ', '')))
}
const guardado = (page: Page, texto: string) => expect(aviso(page)).toContainText(texto)

/** Lo que lee otra ventana: viene de la base, no de lo que quedó en pantalla. */
async function guardadaEnLaBase(page: Page) {
  const otra = await page.context().newPage()
  await otra.goto('/panel/pagina')
  await expect(parte(otra, 'Portada').getByRole('listitem')).toHaveCount(5)
  const nombres = await orden(parte(otra, 'Portada'))
  await otra.close()
  return nombres
}

async function enElCatalogo(page: Page) {
  const publica = await page.context().newPage()
  await publica.goto('/catalogo')
  const titulos = publica.getByRole('article').getByRole('heading')
  await expect(titulos.first()).toBeVisible()
  const nombres = await titulos.allTextContents()
  await publica.close()
  return nombres
}
/** En el mismo orden, aunque haya otros en medio. */
const enOrden = (todos: string[], esperados: string[]) =>
  expect(todos.filter((n) => esperados.includes(n))).toEqual(esperados)

test('ordenar una categoría con teclado, con botones y con mouse; se ve en la página', async ({
  browser,
}) => {
  const page = await abrirPanel(browser, '/panel/pagina')
  await page
    .getByRole('group', { name: 'Categorías' })
    .getByRole('button', { name: /Periféricos/ })
    .click()
  await expect(parte(page, 'Fuera del catálogo')).toHaveCount(0)
  const estante = parte(page, 'Periféricos')
  const inicial = await orden(estante)
  const [a, b, c, ...resto] = inicial
  expect(c).toBeDefined()

  // Con teclado: el foco sigue en el botón, aunque la tarjeta cambie de lugar.
  const despues = estante.getByRole('button', { name: `Mover después: ${a}` })
  await despues.focus()
  await page.keyboard.press('Enter')
  await expect.poll(() => orden(estante)).toEqual([b, a, c, ...resto])
  await expect(despues).toBeFocused()
  await guardado(page, 'Se guardó el orden')
  enOrden(await enElCatalogo(page), [b!, a!])

  // Con el mouse, y de regreso con «Deshacer».
  await estante
    .getByRole('link', { name: `Editar ${c}` })
    .dragTo(estante.getByRole('link', { name: `Editar ${b}` }))
  await expect.poll(() => orden(estante)).toEqual([c, b, a, ...resto])
  await expect.poll(async () => (await enElCatalogo(page)).includes(c!)).toBe(true)
  await page.reload()
  await page
    .getByRole('group', { name: 'Categorías' })
    .getByRole('button', { name: /Periféricos/ })
    .click()
  expect(await orden(estante)).toEqual([c, b, a, ...resto])

  // Varios toques seguidos, sin esperar a que se guarde cada uno.
  const antes = estante.getByRole('button', { name: `Mover antes: ${a}` })
  await antes.evaluate((x: HTMLElement) => x.click())
  await antes.evaluate((x: HTMLElement) => x.click())
  expect(await orden(estante)).toEqual([a, c, b, ...resto])
  await expect(antes).toHaveAttribute('aria-disabled', 'true')
  await estante.getByRole('button', { name: `Mover antes: ${b}` }).click()
  await expect.poll(() => orden(estante)).toEqual(inicial)
  const otra = await abrirPanel(browser, '/panel/pagina')
  await expect
    .poll(async () => {
      await otra.reload()
      return orden(parte(otra, 'Periféricos'))
    })
    .toEqual(inicial)
})

test('portada: mover, cambiar, dejar libre, llenar y deshacer', async ({ browser }) => {
  const page = await abrirPanel(browser, '/panel')
  await page
    .getByRole('main')
    .getByRole('link', { name: /Editar la página/ })
    .click()
  const portada = parte(page, 'Portada')
  await expect(portada.getByRole('listitem')).toHaveCount(5)
  const inicial = await orden(portada)
  const [a, b, ...resto] = inicial
  expect(inicial).toHaveLength(5)
  await esAccesible(page)

  await portada.getByRole('button', { name: `Mover después: ${a}` }).click()
  await guardado(page, 'Se guardaron los destacados')
  expect(await orden(portada)).toEqual([b, a, ...resto])
  // La página todavía no dibuja los destacados: por ahora se comprueba en otra ventana del panel.
  expect(await guardadaEnLaBase(page)).toEqual([b, a, ...resto])
  await boton(page, 'Deshacer').click()
  await guardado(page, 'Se deshizo')
  await expect.poll(() => orden(portada)).toEqual(inicial)

  await boton(page, 'Cambiar el puesto 2').click()
  const dialogo = page.getByRole('dialog', { name: 'Producto para el puesto 2' })
  // Solo lo que se puede poner: ni los que ya están ni los de fuera.
  await expect(dialogo.getByRole('button', { name: a })).toHaveCount(0)
  await expect(dialogo.getByRole('button', { name: /Kolink/ })).toHaveCount(0)
  await dialogo.getByLabel('Buscar').fill('G305')
  await esAccesible(page)
  await dialogo.getByRole('button', { name: /G305/ }).click()
  await expect(dialogo).toHaveCount(0)
  await expect.poll(async () => (await orden(portada))[1]).toMatch(/G305/)
  await guardado(page, 'Se guardaron los destacados')
  await boton(page, 'Deshacer').click()
  await guardado(page, 'Se deshizo')

  await boton(page, 'Cambiar el puesto 2').click()
  await boton(page, 'Dejar libre el puesto').click()
  await expect(portada).toContainText('2. Libre')
  await guardado(page, 'Se guardaron los destacados')
  await expect.poll(() => orden(portada)).toEqual([a, ...resto])
  await boton(page, 'Escoger producto para el puesto 2').click()
  await page.getByRole('dialog').getByRole('button', { name: b }).click()
  await expect.poll(() => orden(portada)).toEqual(inicial)
  await expect.poll(() => guardadaEnLaBase(page)).toEqual(inicial)
})

test('si no se pudo guardar, el orden regresa y se dice por qué', async ({ browser }) => {
  const [una, otra] = await Promise.all([
    abrirPanel(browser, '/panel/pagina'),
    abrirPanel(browser, '/panel/pagina'),
  ])
  const portada = parte(una, 'Portada')
  const inicial = await orden(portada)
  const [a, b, c, ...resto] = inicial
  const mover = (page: Page, nombre: string) =>
    parte(page, 'Portada')
      .getByRole('button', { name: `Mover después: ${nombre}` })
      .click()

  await una.route('**/panel/pagina', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue()))
  await mover(una, a!)
  await expect(una.getByText(/No se pudo guardar/)).toBeVisible()
  expect(await orden(portada)).toEqual(inicial)
  await una.unroute('**/panel/pagina')

  // Otra persona movió antes: se ve lo suyo, no lo propio.
  await mover(otra, b!)
  await guardado(otra, 'Se guardaron los destacados')
  await mover(una, a!)
  await expect(una.getByText(/Otra persona cambió los destacados/)).toBeVisible()
  await expect.poll(() => orden(portada)).toEqual([a, c, b, ...resto])
  await boton(otra, 'Deshacer').click()
  await guardado(otra, 'Se deshizo')
})

test('los de fuera se encuentran con un botón, y todo cabe en celular', async ({ browser }) => {
  const page = await abrirPanel(browser, '/panel/pagina')
  await page.setViewportSize({ width: 390, height: 844 })
  const cinta = page.getByRole('group', { name: 'Categorías' })
  await cinta.getByRole('button', { name: /^Fuera \d/ }).click()
  const fuera = parte(page, 'Fuera del catálogo')
  await expect(fuera.getByRole('link', { name: /Kolink/ })).toBeVisible()
  await expect(parte(page, 'Periféricos')).toHaveCount(0)
  await cinta.getByRole('button', { name: /^Todo/ }).click()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  await page.setViewportSize({ width: 390, height: 9000 })
  await esAccesible(page)
  await parte(page, 'Portada')
    .getByRole('link', { name: /^Editar / })
    .first()
    .click()
  await expect(page.getByRole('heading', { level: 1, name: 'Editar producto' })).toBeVisible()
})
