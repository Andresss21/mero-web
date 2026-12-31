import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { escenas } from '../../src/componentes/publico/catalogo/escenas'
import { comparar, sinRegistrar, type Caja } from './comparar'

type Estantes = Record<string, Record<string, Caja>>
const diseno: Record<string, { cabeza: Record<string, Caja>; todo: Estantes; sola: Estantes }> = JSON.parse(
  readFileSync(new URL('./catalogo.json', import.meta.url), 'utf8'),
)
const NOMBRES: Record<string, string> = {
  graficas: 'Tarjetas gráficas',
  monitores: 'Monitores',
  perifericos: 'Periféricos',
  gabinetes: 'Gabinetes y fuentes',
}

const MUESTRA = '/muestra/catalogo'
const abrir = async (page: Page, ruta = MUESTRA) => {
  await sinRegistrar(page)
  await page.goto(ruta)
  await page.evaluate(() => document.fonts.ready)
}
const estante = (page: Page, nombre: string) => page.getByRole('region', { name: nombre, exact: true })
const estantes = (page: Page) => page.getByRole('region', { name: 'Productos' }).getByRole('region')
const tarjetas = (page: Page) => page.getByRole('main').getByRole('article')
const cinta = (page: Page) => page.getByRole('group', { name: 'Categorías' }).getByRole('button')
const buscar = (page: Page) => page.getByRole('searchbox', { name: 'Buscar' })
const elegidas = (page: Page) =>
  page.getByRole('group', { name: 'Categorías' }).locator('[aria-pressed=true]')

const partesDe = (page: Page, id: string) => {
  const e = estante(page, NOMBRES[id]!)
  return {
    estante: e,
    titulo: e.getByRole('heading', { level: 2 }),
    escena: e.locator('[data-escena]'),
    tarjeta: e.getByRole('article').first(),
    ultima: e.getByRole('article').last(),
    cotizar: e.getByRole('link'),
    abrir: e.locator('header').getByRole('button'),
    abajo: e.locator(':scope > button'),
  }
}

for (const [ancho, alto] of [
  [1440, 810],
  [1024, 800],
  [390, 844],
] as const)
  test.describe(`como el diseño, ${ancho} px`, () => {
    test.use({ viewport: { width: ancho, height: alto }, contextOptions: { reducedMotion: 'reduce' } })
    const esperado = diseno[ancho]!

    test('cabecera y cinta', async ({ page }) => {
      await abrir(page)
      const main = page.getByRole('main')
      await comparar(esperado.cabeza, {
        cabeza: main.locator('section').first(),
        titulo: main.getByRole('heading', { level: 1 }),
        texto: main.getByText('Catálogo de temporada'),
        buscar: buscar(page),
        ordenar: page.getByRole('combobox', { name: 'Ordenar' }),
        mero: main.locator('section').first().locator('img'),
        cinta: page.getByRole('group', { name: 'Categorías' }).locator('..'),
        todo: cinta(page).first(),
        redes: cinta(page).last(),
        estantes: page.getByRole('region', { name: 'Productos' }),
      })
    })

    for (const [vista, medidas] of [
      ['todo', esperado.todo],
      ['sola', esperado.sola],
    ] as const)
      for (const [id, partes] of Object.entries(medidas))
        test(`${id}, ${vista === 'todo' ? 'entre todas' : 'sola'}`, async ({ page }) => {
          await abrir(page, vista === 'todo' ? MUESTRA : `${MUESTRA}#${id}`)
          if (vista === 'sola') await expect(estantes(page)).toHaveCount(1)
          const lugares = partesDe(page, id)
          await comparar(partes, lugares, lugares.estante)
        })
  })

// A propósito distinto del diseño, que cortaba las piezas en los paneles anchos.
for (const ancho of [320, 390, 600, 860, 861, 1024, 1180, 1181, 1440, 1920])
  test(`lo principal de cada escena se ve completo, ${ancho} px`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 900 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await abrir(page)
    await expect(estantes(page)).toHaveCount(8)
    // La forma del panel depende de cuántos productos hay y de si la categoría está sola.
    for (const [cantidad, unica] of [
      ['0', false],
      ['1', false],
      ['2', false],
      ['1', true],
      ['4', true],
    ] as const) {
      const medidas = await estantes(page).evaluateAll(
        (lista, [cantidad, unica]) => {
          for (const e of lista) {
            e.dataset.cantidad = cantidad
            e.toggleAttribute('data-unica', unica)
          }
          return lista.map((e) => {
            const panel = e.querySelector('[data-escena]')!
            const { x, y, width, height } = panel.getBoundingClientRect()
            const m = panel.firstElementChild!.getBoundingClientRect()
            const imagen = { x: m.x - x, y: m.y - y, ancho: m.width, alto: m.height }
            return { ancho: width, alto: height, imagen }
          })
        },
        [cantidad, unica] as const,
      )
      expect(medidas).toHaveLength(Object.keys(escenas).length)
      Object.entries(escenas).forEach(([id, { foco }], i) => {
        const { ancho: w, alto: h, imagen } = medidas[i]!
        const caso = `${id}, ${cantidad} productos${unica ? ', sola' : ''}, panel de ${w} × ${h}`
        const x = (n: number) => imagen.x + (imagen.ancho * n) / 100
        const y = (n: number) => imagen.y + (imagen.alto * n) / 100
        expect(x(foco.izquierda), `${caso}: izquierda`).toBeGreaterThanOrEqual(0)
        expect(x(foco.derecha), `${caso}: derecha`).toBeLessThanOrEqual(w)
        expect(y(foco.arriba), `${caso}: arriba`).toBeGreaterThanOrEqual(h * 0.02)
        expect(y(foco.abajo), `${caso}: abajo`).toBeLessThanOrEqual(h * 0.98)
        expect(y(93), `${caso}: queda un hueco debajo`).toBeGreaterThanOrEqual(h - 0.5)
        expect(imagen.ancho / imagen.alto, `${caso}: deformada`).toBeCloseTo(1200 / 1100, 1)
      })
    }
  })

test('avisa una sola vez que los precios son de ejemplo, en todas las vistas', async ({ page }) => {
  for (const ruta of [MUESTRA, `${MUESTRA}#redes`, `${MUESTRA}?caso=vacio`]) {
    await abrir(page, ruta)
    const nota = page.getByText('de ejemplo')
    await expect(nota).toHaveCount(1)
    await expect(nota).toBeVisible()
  }
})

test('buscar ignora tildes y mayúsculas, y avisa cuántos hay', async ({ page }) => {
  await abrir(page)
  await buscar(page).fill('TECLADO mecanico')
  await expect(tarjetas(page)).toHaveCount(1)
  await expect(tarjetas(page)).toContainText('Logitech G910')
  await expect(page.getByRole('main').getByRole('status')).toHaveText('1 producto')
  await buscar(page).fill('')
  await expect(estantes(page)).toHaveCount(8)
})

test('sin resultados, ofrece cotizar justo lo que se buscó', async ({ page }) => {
  await abrir(page)
  await buscar(page).fill('silla de oficina')
  await expect(tarjetas(page)).toHaveCount(0)
  await expect(page.getByRole('main').getByRole('status')).toHaveText('Sin resultados')
  const cotizar = page.getByRole('main').getByRole('link', { name: /Se consigue igual/ })
  const mensaje = new URL((await cotizar.getAttribute('href'))!).searchParams.get('text')
  expect(mensaje).toBe('Hola, Mero. Ando buscando: silla de oficina. ¿Lo consiguen?')
})

test('ordenar usa el precio con descuento y respeta la categoría', async ({ page }) => {
  await abrir(page, `${MUESTRA}#perifericos`)
  await expect(estantes(page)).toHaveCount(1)
  const orden = page.getByRole('combobox', { name: 'Ordenar' })
  await orden.selectOption('Precio más bajo')
  await expect(tarjetas(page).getByRole('heading')).toHaveText([
    'Logitech G305',
    'Logitech G910',
    'Logitech G502 X Plus',
  ])
  await orden.selectOption('Precio más alto')
  await expect(tarjetas(page).getByRole('heading').first()).toHaveText('Logitech G502 X Plus')
})

test('catálogo vacío: una sola tarjeta para cotizar', async ({ page }) => {
  await abrir(page, `${MUESTRA}?caso=vacio`)
  await expect(estantes(page)).toHaveCount(0)
  await expect(page.getByRole('main').getByRole('link')).toHaveCount(1)
})

test('una categoría sin escena muestra su producto', async ({ page }) => {
  await abrir(page, `${MUESTRA}?caso=sin-escena`)
  await expect(estante(page, 'Sillas').locator('[data-escena] img')).toHaveAttribute('src', /ryzen/)
})

test('la categoría se elige desde la cinta, el estante, el menú y la dirección', async ({ page }) => {
  await abrir(page, '/catalogo#redes')
  await expect(elegidas(page)).toContainText('Redes')
  await expect(estantes(page)).toHaveCount(1)

  // La cinta no suma pasos a «atrás».
  const pasos = await page.evaluate(() => history.length)
  await cinta(page).filter({ hasText: 'Todo' }).click()
  await expect(estantes(page)).toHaveCount(8)
  await page
    .getByRole('button', { name: /^Ver .*monitores/ })
    .first()
    .click()
  await expect(page).toHaveURL('/catalogo#monitores')
  await expect(elegidas(page)).toContainText('Monitores')
  expect(await page.evaluate(() => history.length)).toBe(pasos)

  await page.getByRole('button', { name: 'Abrir el menú' }).click()
  await page.getByRole('dialog', { name: 'Menú' }).getByRole('link', { name: 'Placas madre' }).click()
  await expect(elegidas(page)).toContainText('Placas')
  await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(2)
  await page.goBack()
  await expect(elegidas(page)).toContainText('Monitores')
})

test('desde el inicio, el menú abre la categoría, y «atrás» y «adelante» la conservan', async ({ page }) => {
  await abrir(page, '/')
  await page.evaluate(() => scrollTo(0, innerHeight))
  await page.getByRole('button', { name: 'Abrir el menú' }).click()
  await page.getByRole('dialog', { name: 'Menú' }).getByRole('link', { name: 'Redes y WiFi' }).click()
  await expect(page).toHaveURL('/catalogo#redes')
  await expect(estantes(page)).toHaveCount(1)
  await page.goBack()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Todo lo que')
  await page.goForward()
  await expect(elegidas(page)).toContainText('Redes')
  await expect(estantes(page)).toHaveCount(1)
})

test('«Catálogo» en el encabezado empieza de cero; ir al contacto no pierde la categoría', async ({
  page,
}) => {
  await abrir(page, '/catalogo#monitores')
  await buscar(page).fill('acer')
  await expect(tarjetas(page)).toHaveCount(1)
  await page.evaluate(() => scrollTo(0, innerHeight))
  await page.getByRole('button', { name: 'Abrir el menú' }).click()
  await page.getByRole('dialog', { name: 'Menú' }).getByRole('link', { name: 'Contacto' }).click()
  await expect(page.getByRole('contentinfo')).toBeInViewport()
  await expect(elegidas(page)).toContainText('Monitores')

  await page
    .getByRole('navigation', { name: 'Principal' })
    .getByRole('link', { name: 'Catálogo' })
    .dispatchEvent('click')
  await expect(page).toHaveURL('/catalogo')
  await expect(buscar(page)).toHaveValue('')
  await expect(estantes(page)).toHaveCount(8)
})

test('al elegir con la página bajada, la cinta queda arriba y el estante a la vista', async ({ page }) => {
  await abrir(page, '/catalogo')
  await page.evaluate(() => scrollTo(0, 3000))
  await cinta(page).filter({ hasText: 'Redes' }).click()
  await expect(estante(page, 'Redes y WiFi').getByRole('heading', { level: 2 })).toBeInViewport()
})

test('sin JavaScript se leen todos los estantes y WhatsApp abre', async ({ browser, baseURL }) => {
  const contexto = await browser.newContext({ javaScriptEnabled: false, baseURL })
  const page = await contexto.newPage()
  await page.goto('/catalogo')
  await expect(estantes(page)).toHaveCount(8)
  await expect(page.getByRole('link', { name: /^Escribir al/ })).toHaveAttribute(
    'href',
    /^https:\/\/wa\.me\//,
  )
  await contexto.close()
})
