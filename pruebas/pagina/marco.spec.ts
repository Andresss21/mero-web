import { readFileSync } from 'node:fs'
import { expect, test, type Locator, type Page } from '@playwright/test'

/** Medidas tomadas del diseño, en píxeles: `[x, y, ancho, alto]`. Las del pie, desde su esquina. `null`: depende del número de teléfono. */
type Caja = (number | null)[]
const diseno: Record<string, Record<string, Record<string, Caja>>> = JSON.parse(
  readFileSync(new URL('./marco.json', import.meta.url), 'utf8'),
)

async function comparar(esperado: Record<string, Caja>, partes: Record<string, Locator>, desde?: Locator) {
  expect(Object.keys(partes).sort()).toEqual(Object.keys(esperado).sort())
  await expect(async () => {
    const origen = (await desde?.boundingBox()) ?? { x: 0, y: 0 }
    const lejos: string[] = []
    for (const [parte, medidas] of Object.entries(esperado)) {
      const r = (await partes[parte]!.boundingBox())!
      const medido = [r.x - origen.x, r.y - origen.y, r.width, r.height]
      medidas.forEach((v, i) => {
        const diferencia = v === null ? 0 : medido[i]! - v
        if (Math.abs(diferencia) > 1)
          lejos.push(`${parte} ${['x', 'y', 'ancho', 'alto'][i]}: ${diferencia.toFixed(1)}`)
      })
    }
    expect(lejos).toEqual([])
  }).toPass({ timeout: 5000 })
}

const abrir = async (page: Page, ruta = '/') => {
  await page.goto(ruta)
  await page.evaluate(() => document.fonts.ready)
}
const menu = (page: Page) => page.getByRole('dialog', { name: 'Menú' })
const cajon = (page: Page) => page.getByRole('dialog', { name: 'Tu caja' })
const botonCaja = (page: Page) => page.getByRole('button', { name: /^Tu caja/ })
const botonMenu = (page: Page) => page.getByRole('button', { name: 'Abrir el menú' })
const bajar = (page: Page) => page.evaluate(() => scrollTo(0, innerHeight))

const pantallas = { '1440': { width: 1440, height: 810 }, '390': { width: 390, height: 844 } }

for (const [ancho, viewport] of Object.entries(pantallas))
  test.describe(`como el diseño, ${ancho} px`, () => {
    test.use({ viewport, contextOptions: { reducedMotion: 'reduce' } })
    const esperado = diseno[ancho]!

    test('encabezado', async ({ page }) => {
      await abrir(page)
      const enlaces = page.getByRole('navigation', { name: 'Principal' }).getByRole('link')
      await comparar(esperado.encabezado!, {
        logo: page.getByRole('link', { name: 'Mero, inicio' }).locator('svg'),
        caja: botonCaja(page),
        ...(ancho === '1440'
          ? { primero: enlaces.first(), ultimo: enlaces.last() }
          : { abrir: botonMenu(page) }),
      })
      await bajar(page)
      await comparar(esperado.bajo!, { caja: botonCaja(page), abrir: botonMenu(page) })
    })

    test('menú', async ({ page }) => {
      await abrir(page)
      await bajar(page)
      await botonMenu(page).click()
      const secciones = menu(page).getByRole('navigation', { name: 'Secciones' }).getByRole('link')
      await comparar(esperado.menu!, {
        cerrar: menu(page).getByRole('button', { name: 'Cerrar el menú' }),
        primero: secciones.first(),
        ultimo: secciones.last(),
        categoria: menu(page).getByRole('navigation', { name: 'Categorías' }).getByRole('link').first(),
        mero: menu(page).locator('img'),
      })
    })

    test('cajón vacío', async ({ page }) => {
      await abrir(page)
      await botonCaja(page).click()
      await comparar(esperado.cajon!, {
        cajon: cajon(page),
        titulo: cajon(page).getByRole('heading'),
        cerrar: cajon(page).getByRole('button', { name: 'Cerrar la caja' }),
        mero: cajon(page).locator('img'),
        boton: cajon(page).getByRole('link', { name: 'Ver el catálogo' }),
      })
    })

    test('pie', async ({ page }) => {
      await abrir(page)
      const pie = page.getByRole('contentinfo')
      await pie.scrollIntoViewIfNeeded()
      await comparar(
        esperado.pie!,
        {
          pie,
          titulo: pie.getByRole('heading'),
          texto: pie.getByText('Sin formularios.'),
          boton: pie.getByRole('link', { name: /^Escribir al/ }),
          mero: pie.getByRole('button', { name: 'Saludar a Mero' }),
          logo: pie.locator('img[src*=logo]'),
          legal: pie.getByText(/^©/).locator('..'),
        },
        pie,
      )
    })
  })

test('el menú se usa con el teclado', async ({ page }) => {
  await abrir(page)
  await bajar(page)
  await botonMenu(page).focus()
  await page.keyboard.press('Enter')
  await expect(menu(page).getByRole('button', { name: 'Cerrar el menú' })).toBeFocused()
  // El foco no sale hacia la página que queda detrás.
  for (let i = 0; i < 20; i++) {
    await page.keyboard.press('Tab')
    expect(
      await page.evaluate(() => !document.activeElement?.closest('header, main, footer')),
      `tabulación ${i + 1}`,
    ).toBe(true)
  }
  await page.keyboard.press('Escape')
  await expect(menu(page)).toBeHidden()
  await expect(botonMenu(page)).toBeFocused()
})

test('el primer Tab ofrece saltar al contenido', async ({ page }) => {
  await abrir(page)
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Saltar al contenido' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('main')).toBeFocused()
})

test('se navega entre páginas y secciones, y «atrás» deja el menú cerrado', async ({ page }) => {
  await abrir(page)
  await bajar(page)
  await botonMenu(page).click()
  await menu(page).getByRole('link', { name: 'Catálogo', exact: true }).click()
  await expect(page).toHaveURL('/catalogo')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nuestros productos')
  await expect(menu(page)).toBeHidden()
  expect(await page.evaluate(() => scrollY)).toBe(0)

  await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Preguntas' }).click()
  await expect(page).toHaveURL('/#preguntas')
  await expect(page.locator('#preguntas')).toBeInViewport({ ratio: 0.5 })

  await botonMenu(page).click()
  await page.goBack()
  await expect(page).toHaveURL('/catalogo')
  await expect(menu(page)).toBeHidden()
  // Con el menú cerrado, la página vuelve a responder a la rueda.
  await page.mouse.move(400, 400)
  await page.mouse.wheel(0, 900)
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(300)
})

test('una sección de la misma página se recorre sin saltar', async ({ page }) => {
  await abrir(page)
  await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Cómo llega' }).click()
  await expect
    .poll(() => page.evaluate(() => document.querySelector('#ruta')!.getBoundingClientRect().top))
    .toBeCloseTo(0, -1)
  await expect(page).toHaveURL('/#ruta')
})

for (const reducedMotion of ['no-preference', 'reduce'] as const)
  test(`el menú lleva a una sección de la misma página, movimiento: ${reducedMotion}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion })
    await abrir(page)
    await bajar(page)
    for (const [nombre, seccion] of [
      ['Preguntas', '#preguntas'],
      ['Contacto', '#contacto'],
      ['Cómo llega', '#ruta'],
      ['Inicio', 'main'],
    ] as const) {
      await botonMenu(page).click()
      await menu(page).getByRole('link', { name: nombre }).click()
      await expect(menu(page)).toBeHidden()
      await expect(async () => {
        const arriba = await page.locator(seccion).evaluate((e) => Math.abs(e.getBoundingClientRect().top))
        expect(arriba, nombre).toBeLessThan(5)
      }).toPass({ timeout: 4000 })
      if (nombre !== 'Inicio') await expect(page).toHaveURL(`/${seccion}`)
    }
  })

test('sin errores y sin desplazamiento horizontal', async ({ page }) => {
  const errores: string[] = []
  page.on('console', (m) => m.type() === 'error' && errores.push(m.text()))
  page.on('pageerror', (e) => errores.push(e.message))
  for (const ancho of [320, 390, 861, 1440]) {
    await page.setViewportSize({ width: ancho, height: 800 })
    for (const ruta of ['/', '/catalogo']) {
      await abrir(page, ruta)
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${ruta} a ${ancho}`).toBe(
        ancho,
      )
    }
  }
  expect(errores).toEqual([])
})
