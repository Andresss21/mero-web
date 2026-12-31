import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import type { Registro } from '../../src/compartido/tipos/consultas'
import { comparar, sinRegistrar, type Caja } from './comparar'

const diseno: Record<string, Record<'ruta' | 'presupuesto' | 'preguntas', Record<string, Caja>>> = JSON.parse(
  readFileSync(new URL('./final.json', import.meta.url), 'utf8'),
)

const ruta = (page: Page) => page.getByRole('region', { name: 'Cómo llega' })
const presupuesto = (page: Page) => page.getByRole('region', { name: 'Presupuesto' })
const preguntas = (page: Page) => page.getByRole('region', { name: 'Preguntas' })
const camion = (page: Page) => ruta(page).locator('[data-parte=camion]')
const pausa = (page: Page) => ruta(page).getByRole('button', { name: /el movimiento$/ })
const xDelCamion = (page: Page) =>
  camion(page).evaluate((c: HTMLElement) => new DOMMatrix(getComputedStyle(c).transform).e / c.offsetWidth)
const verRuta = (page: Page) =>
  ruta(page)
    .locator('[data-parte=mapa]')
    .evaluate((m) => m.scrollIntoView({ block: 'center' }))
const seMueve = async (page: Page) => {
  const antes = await xDelCamion(page)
  await page.waitForTimeout(400)
  return (await xDelCamion(page)) !== antes
}

async function abrir(page: Page, direccion = '/') {
  await sinRegistrar(page)
  await page.goto(direccion)
  await page.evaluate(() => document.fonts.ready)
}

for (const [pantalla, esperado] of Object.entries(diseno))
  test(`como el diseño, ${pantalla} px`, async ({ page }) => {
    const [width, height] = pantalla.split('x').map(Number) as [number, number]
    await page.setViewportSize({ width, height })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await abrir(page)
    const r = ruta(page)
    await comparar(
      esperado.ruta,
      {
        seccion: r,
        titulo: r.getByRole('heading', { level: 2 }),
        mapa: r.locator('[data-parte=mapa]'),
        camion: camion(page),
        parada1: r.getByRole('listitem').first(),
        parada3: r.getByRole('listitem').last(),
      },
      r,
    )
    const p = presupuesto(page)
    await comparar(
      esperado.presupuesto,
      {
        seccion: p,
        frase: p.locator('p').first(),
        busca: p.getByLabel('Qué buscás'),
        uso: p.getByLabel('Para qué'),
        cifra: p.locator('output'),
        monto: p.getByRole('slider'),
        texto: p.getByText('Contanos la idea'),
        boton: p.getByRole('link', { name: 'Pedir propuesta' }),
        cara: p.locator('> div').last(),
      },
      p,
    )
    const q = preguntas(page)
    await comparar(
      esperado.preguntas,
      {
        seccion: q,
        titulo: q.getByRole('heading'),
        calcomania: q.locator('h2 + div'),
        primera: q.locator('details').first(),
        ultima: q.locator('details').last(),
      },
      q,
    )
  })

for (const ancho of [1920, 1440, 1024, 900, 390, 320])
  test(`los títulos de las paradas no se cortan, ${ancho} px`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: 800 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await abrir(page)
    for (const titulo of await ruta(page).getByRole('heading', { level: 3 }).all())
      expect(
        await titulo.evaluate((t) => {
          const texto = document.createRange()
          texto.selectNodeContents(t)
          return texto.getBoundingClientRect().right
        }),
      ).toBeLessThan(ancho)
  })

for (const width of [390, 1440])
  test(`los títulos animados no mueven lo que sigue, ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    await abrir(page)
    const alto = () => page.evaluate(() => document.documentElement.scrollHeight)
    await expect.poll(() => preguntas(page).locator('h2').getAttribute('style')).toContain('opacity')
    const antes = await alto()
    for (const seccion of ['Cómo llega', 'Presupuesto', 'Preguntas'])
      await page.getByRole('region', { name: seccion }).evaluate((s) => s.scrollIntoView())
    await expect(preguntas(page).locator('h2')).toHaveCSS('opacity', '1')
    expect(await alto()).toBe(antes)
  })

test('el camión recorre las tres paradas y vuelve a empezar', async ({ page }) => {
  await abrir(page)
  await verRuta(page)
  const activa = () =>
    ruta(page)
      .getByRole('listitem')
      .evaluateAll((l) => l.findIndex((p) => p.dataset.activa === 'true'))
  for (const [parada, x] of [
    [0, -0.287],
    [1, 0.075],
    [2, 0.42],
    [0, -0.287],
  ] as const) {
    await expect.poll(activa, { timeout: 9000 }).toBe(parada)
    await expect
      .poll(async () => Math.abs((await xDelCamion(page)) - x), { timeout: 3000 })
      .toBeLessThan(0.01)
    // En celular el mapa sigue al camión.
    const r = (await camion(page).boundingBox())!
    expect(r.x + r.width / 2).toBeGreaterThan(0)
  }
})

test('en celular, el camión siempre queda a la vista en las paradas', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await abrir(page)
  await verRuta(page)
  for (const parada of [0, 1, 2]) {
    await expect(ruta(page).getByRole('listitem').nth(parada)).toHaveAttribute('data-activa', 'true', {
      timeout: 9000,
    })
    await page.waitForTimeout(800)
    const r = (await camion(page).boundingBox())!
    // El camión mide 0.12 del mapa, a cada lado del centro unos 60 px.
    expect(r.x + r.width / 2).toBeGreaterThan(60)
    expect(r.x + r.width / 2).toBeLessThan(330)
  }
})

test('el camión se detiene fuera de la vista y con la pausa, que es la misma de la portada', async ({
  page,
}) => {
  await abrir(page)
  // Su lugar antes de salir: la animación ya está montada.
  await expect.poll(() => xDelCamion(page)).toBeCloseTo(-0.62)
  expect(await seMueve(page)).toBe(false)
  await verRuta(page)
  await expect.poll(() => seMueve(page)).toBe(true)
  await pausa(page).click()
  expect(await seMueve(page)).toBe(false)
  await expect(
    page.getByRole('region', { name: 'Mero, componentes de PC por encargo' }).getByRole('button', {
      name: 'Reanudar el movimiento',
    }),
  ).toBeAttached()
  await pausa(page).click()
  await expect.poll(() => seMueve(page), { timeout: 8000 }).toBe(true)
})

test('en pausa desde antes de llegar, el camión se ve en la última parada', async ({ page }) => {
  await abrir(page)
  await page.getByRole('button', { name: 'Pausar el movimiento' }).first().click()
  await verRuta(page)
  await expect.poll(() => xDelCamion(page)).toBeCloseTo(0.42, 1)
  await expect(ruta(page).getByRole('listitem').last()).toHaveAttribute('data-activa', 'true')
})

test('el presupuesto arma el mensaje, cambia la cara y se registra', async ({ page }) => {
  const registrado: Registro[] = []
  await abrir(page)
  await page.route('**/api/publico/registro', (r) => {
    registrado.push(r.request().postDataJSON())
    return r.fulfill({ status: 204 })
  })
  await page.context().route('https://wa.me/**', (r) => r.fulfill({ body: 'WhatsApp' }))
  const p = presupuesto(page)
  const monto = p.getByRole('slider')
  const cara = () =>
    p
      .locator('> div')
      .last()
      .locator('img')
      .evaluateAll((l) =>
        l
          .filter((i) => getComputedStyle(i).visibility === 'visible')
          .map((i) => (i as HTMLImageElement).src.split('/').at(-1)),
      )
  for (const [valor, pose] of [
    ['50', 'c_decidido'],
    ['200', 'c_feliz'],
    ['600', 'c_guino'],
    ['1100', 'c_emocion'],
    ['1900', 'c_sorpresa'],
  ] as const) {
    await monto.fill(valor)
    await expect.poll(cara).toEqual([`${pose}.webp`])
  }

  await p.getByLabel('Qué buscás').selectOption('una laptop')
  await p.getByLabel('Para qué').selectOption('estudiar')
  await monto.focus()
  await page.keyboard.press('End')
  await expect(p.locator('output')).toHaveText('$2,500 o más')
  await expect(monto).toHaveAttribute('aria-valuetext', '2500 dólares o más')
  const ventana = page.waitForEvent('popup')
  await p.getByRole('link', { name: 'Pedir propuesta' }).click()
  const texto = new URL((await ventana).url()).searchParams.get('text')
  expect(texto).toMatch(
    /^Hola, Mero\. Quiero una laptop para estudiar\. Mi presupuesto es de \$2,500 o más\. ¿Qué me recomiendan\?\n\nCódigo: M-/,
  )
  await expect.poll(() => registrado.length).toBe(1)
  expect(registrado[0]).toMatchObject({
    via: 'presupuesto',
    busca: 'una laptop',
    uso: 'estudiar',
    montoCentavos: 250000,
  })
})

test('un cambio hecho antes de que la página arranque no se pierde', async ({ page }) => {
  await sinRegistrar(page)
  // Cambia los campos apenas existen, sin esperar a React.
  await page.addInitScript(() => {
    new MutationObserver((_, observador) => {
      const monto = document.querySelector<HTMLInputElement>('#monto')
      const uso = document.querySelectorAll<HTMLSelectElement>('#presupuesto select')[1]
      if (!monto || !uso) return
      observador.disconnect()
      monto.value = '2000'
      uso.value = 'programar'
    }).observe(document, { childList: true, subtree: true })
  })
  await page.goto('/')
  await expect(presupuesto(page).locator('output')).toHaveText('$2,000')
  await expect(presupuesto(page).getByRole('link', { name: 'Pedir propuesta' })).toHaveAttribute(
    'href',
    new RegExp(`${encodeURIComponent('para programar. Mi presupuesto es de $2,000')}`),
  )
})

test('las preguntas se abren con el teclado', async ({ page }) => {
  await abrir(page)
  const segunda = preguntas(page).locator('details').nth(1)
  await expect(preguntas(page).locator('details').first()).toHaveAttribute('open')
  await segunda.locator('summary').focus()
  await page.keyboard.press('Enter')
  await expect(segunda.getByText('Quince días o menos.')).toBeVisible()
})

test.describe('telón', () => {
  const telon = (page: Page) => page.locator('.publico > [aria-hidden=true]').last()
  /** Anota si el telón llegó a cubrir y con qué página detrás. */
  const vigilar = (page: Page) =>
    telon(page).evaluate((t) => {
      const w = window as unknown as { cubrio: number }
      w.cubrio = 0
      const mirar = () => {
        const r = t.getBoundingClientRect()
        if (getComputedStyle(t).visibility === 'visible' && Math.abs(r.top) < 2) w.cubrio++
        requestAnimationFrame(mirar)
      }
      mirar()
    })
  const cubrio = (page: Page) => page.evaluate(() => (window as unknown as { cubrio: number }).cubrio)

  test('cubre al cambiar de página, descubre, y con «atrás» no aparece', async ({ page }) => {
    await abrir(page)
    await vigilar(page)
    for (let i = 1; i <= 2; i++) {
      await page.getByRole('link', { name: 'Ver el catálogo' }).first().click()
      await expect(page).toHaveURL('/catalogo')
      await expect(page.getByRole('heading', { level: 1, name: 'Nuestros productos' })).toBeVisible()
      await expect(telon(page)).toBeHidden()
      const veces = await cubrio(page)
      expect(veces).toBeGreaterThan(0)
      await page.goBack()
      await expect(page).toHaveURL('/')
      await page.waitForTimeout(400)
      expect(await cubrio(page)).toBe(veces)
    }
  })

  test('si la página nueva no llega, se levanta igual', async ({ page }) => {
    await abrir(page)
    await vigilar(page)
    await page.route('**/catalogo*', () => {})
    await page.getByRole('link', { name: 'Ver el catálogo' }).first().click()
    await expect.poll(() => cubrio(page)).toBeGreaterThan(0)
    await expect(telon(page)).toBeHidden({ timeout: 4000 })
  })

  test('lleva a una sección de la otra página', async ({ page }) => {
    await abrir(page, '/catalogo')
    await vigilar(page)
    await page
      .getByRole('navigation', { name: 'Principal' })
      .getByRole('link', { name: 'Presupuesto' })
      .click()
    await expect(page).toHaveURL('/#presupuesto')
    await expect(telon(page)).toBeHidden()
    expect(await cubrio(page)).toBeGreaterThan(0)
    await expect
      .poll(() => presupuesto(page).evaluate((p) => Math.abs(p.getBoundingClientRect().top)))
      .toBeLessThan(5)
  })

  test('con movimiento reducido no aparece', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await abrir(page)
    await vigilar(page)
    await page.getByRole('link', { name: 'Ver el catálogo' }).first().click()
    await expect(page).toHaveURL('/catalogo')
    expect(await cubrio(page)).toBe(0)
  })
})
