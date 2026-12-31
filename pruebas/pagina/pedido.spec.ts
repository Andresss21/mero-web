import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { comparar, sinRegistrar, type Caja } from './comparar'

const diseno: Record<string, Record<'pedido' | 'adelanto', Record<string, Caja>>> = JSON.parse(
  readFileSync(new URL('./pedido.json', import.meta.url), 'utf8'),
)
const MUESTRA = '/muestra/catalogo?caso=pedido'

const pedido = (page: Page) => page.getByRole('region', { name: 'Tu pedido' })
const adelanto = (page: Page) => page.getByRole('region', { name: 'Cero dólares de adelanto' })
const monton = (page: Page) => pedido(page).locator('[data-parte=monton]')
const piezas = (page: Page) => monton(page).locator('img')
const dormido = (page: Page) => page.getByRole('button', { name: 'Despertar a Mero' })
const nombres: Record<string, string> = {
  h610: 'MSI Pro H610M-G',
  a520: 'Asus Prime A520M-K',
  ed320: 'Acer ED320QR',
  retirado: 'Placa vieja',
}

async function abrir(page: Page, caja: [id: keyof typeof nombres, cantidad: number][], ruta = MUESTRA) {
  await sinRegistrar(page)
  await page.route('**/api/publico/verificar', (r) => r.fulfill({ status: 503 }))
  await page.addInitScript(
    (guardada) => {
      if (!localStorage.getItem('mero.caja.v1'))
        localStorage.setItem('mero.caja.v1', JSON.stringify({ ...guardada, cambiada: Date.now() }))
    },
    {
      lineas: caja.map(([id, cantidad]) => ({ id, cantidad, nombre: nombres[id], precioVistoCentavos: 1 })),
      contada: true,
      envio: null,
    },
  )
  await page.goto(ruta)
  await page.evaluate(() => document.fonts.ready)
}
/** El centro de cada pieza, como parte del tamaño de la caja. */
const lugares = (page: Page) =>
  monton(page).evaluate((m) => {
    const caja = m.getBoundingClientRect()
    return [...m.querySelectorAll('img')].map((i) => {
      const r = i.getBoundingClientRect()
      return {
        x: (r.x + r.width / 2 - caja.x) / caja.width,
        y: (r.y + r.height / 2 - caja.y) / caja.height,
        seVe: getComputedStyle(i).visibility === 'visible',
      }
    })
  })
const adentro = (page: Page, cuantas: number) =>
  expect(async () => {
    const l = await lugares(page)
    expect(l).toHaveLength(cuantas)
    for (const { x, y, seVe } of l) {
      expect(seVe).toBe(true)
      expect(x).toBeGreaterThan(0.195)
      expect(x).toBeLessThan(0.775)
      expect(y).toBeGreaterThan(0)
      expect(y).toBeLessThan(0.665)
    }
  }).toPass({ timeout: 8000 })

for (const [pantalla, esperado] of Object.entries(diseno))
  test(`como el diseño, ${pantalla} px`, async ({ page }) => {
    const [width, height] = pantalla.split('x').map(Number) as [number, number]
    await page.setViewportSize({ width, height })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await abrir(page, [
      ['h610', 2],
      ['a520', 1],
    ])
    const p = pedido(page)
    await comparar(
      esperado.pedido,
      {
        pedido: p,
        caja: monton(page),
        mero: p.locator('[data-parte=mero] img'),
        pieza: piezas(page).first(),
        titulo: p.getByRole('heading'),
        globo: p.getByRole('list').locator('..'),
        sacar: p.getByRole('button', { name: 'Sacar MSI Pro H610M-G' }),
        total: p.getByText('$284.87', { exact: true }),
        boton: p.getByRole('button', { name: 'Preparar el mensaje' }),
        nota: p.getByText('Aquí no se cobra nada.'),
      },
      p,
    )
    const a = adelanto(page)
    await comparar(
      esperado.adelanto,
      {
        adelanto: a,
        cero: a.getByRole('img', { name: 'Cero dólares' }),
        dormido: dormido(page),
        titulo: a.getByRole('heading', { level: 2 }),
        texto: a.getByText('Nada de «depositá'),
        local: a.getByRole('heading', { name: 'No hay local' }),
        mano: a.getByRole('heading', { name: 'Se escoge a mano' }),
      },
      a,
    )
  })

test('las piezas caen dentro de la caja, y sacudirla las mueve sin sacarlas', async ({ page }) => {
  await abrir(page, [
    ['h610', 2],
    ['a520', 1],
    ['ed320', 1],
  ])
  await adentro(page, 3)
  await page.waitForTimeout(1200)
  const quietas = await lugares(page)
  await page.getByRole('button', { name: 'Sacudir la caja' }).click()
  await expect
    .poll(async () => {
      const ahora = await lugares(page)
      return Math.max(...ahora.map((l, i) => quietas[i]!.y - l.y))
    })
    .toBeGreaterThan(0.1)
  await page.waitForTimeout(1500)
  await adentro(page, 3)
})

test('sacar una pieza la quita de la caja, del mensaje y del total', async ({ page }) => {
  await abrir(page, [
    ['h610', 2],
    ['a520', 1],
  ])
  const p = pedido(page)
  await adentro(page, 2)
  await expect(p.getByText('Hola, Mero. Quiero estas piezas:')).toBeVisible()
  await p.getByRole('button', { name: 'Sacar MSI Pro H610M-G' }).click()
  await expect(p.getByRole('heading')).toBeFocused()
  await adentro(page, 1)
  await expect(p.getByText('Hola, Mero. Quiero esta pieza:')).toBeVisible()
  await expect(p.locator('b')).toHaveText('$84.89')

  // Sin piezas, el mensaje pregunta por otra y abre WhatsApp de una vez.
  await p.getByRole('button', { name: 'Sacar Asus Prime A520M-K' }).click()
  await expect(piezas(page)).toHaveCount(0)
  const enlace = p.getByRole('link', { name: 'Abrir WhatsApp' })
  const texto = new URL((await enlace.getAttribute('href'))!).searchParams.get('text')
  expect(texto).toBe('Hola, Mero. Ando buscando una pieza que no vi en la página.\n¿Me ayudan a encontrarla?')
})

test('un producto retirado se avisa y no entra en la caja ni en el total', async ({ page }) => {
  await abrir(page, [
    ['retirado', 1],
    ['a520', 1],
  ])
  await expect(pedido(page).getByText('Placa vieja ya no está en el catálogo')).toBeVisible()
  await expect(pedido(page).locator('b')).toHaveText('$84.89')
  await adentro(page, 1)
})

test('«Preparar el mensaje» abre el mensaje listo, y no sigue abierto al volver', async ({ page }) => {
  await abrir(page, [['h610', 1]], '/')
  const p = pedido(page)
  // En el catálogo real el producto tiene otro id: se agrega desde la tira.
  await p.getByRole('button', { name: 'Sacar MSI Pro H610M-G' }).click()
  await page.getByRole('button', { name: 'Agregar a la caja: MSI Pro H610M-G' }).focus()
  await page.keyboard.press('Enter')
  await p.getByRole('button', { name: 'Preparar el mensaje' }).click()
  const cajon = page.getByRole('dialog', { name: 'Tu caja' })
  await expect(cajon.getByRole('heading', { name: 'Así llega el mensaje' })).toBeVisible()
  await expect(cajon.getByText('- MSI Pro H610M-G ($')).toBeVisible()
  await cajon.getByRole('button', { name: 'Volver a la caja' }).click()
  await cajon.getByRole('button', { name: 'Quitar uno de MSI Pro H610M-G' }).click()
  await cajon.getByRole('link', { name: 'Ver el catálogo' }).click()
  await expect(page).toHaveURL(/\/catalogo$/)
  await page.goBack()
  await expect(p.getByRole('heading')).toBeAttached()
  await expect(cajon).toBeHidden()
})

test('al salir y volver, las piezas caen otra vez, sin repetirse', async ({ page }) => {
  await abrir(page, [], '/')
  await page.getByRole('button', { name: 'Agregar a la caja: Asus Prime A520M-K' }).focus()
  await page.keyboard.press('Enter')
  const errores: string[] = []
  page.on('pageerror', (e) => errores.push(e.message))
  for (let i = 0; i < 2; i++) {
    await pedido(page).scrollIntoViewIfNeeded()
    await monton(page).evaluate((m) => m.scrollIntoView({ block: 'center' }))
    await adentro(page, 1)
    await page
      .getByRole('link', { name: 'Mero, inicio' })
      .or(page.getByRole('button', { name: 'Abrir el menú' }))
      .last()
      .click()
    await page.getByRole('dialog').getByRole('link', { name: 'Catálogo', exact: true }).click()
    await expect(page).toHaveURL(/\/catalogo$/)
    await page.goBack()
    await expect(page).toHaveURL(/\/$/)
  }
  expect(errores).toEqual([])
})

test('Mero respira mientras se ve, se despierta al tocarlo y vuelve a dormirse', async ({ page }) => {
  await abrir(page, [])
  const respira = dormido(page).locator('span')
  const y = () => respira.evaluate((s) => new DOMMatrix(getComputedStyle(s).transform).f)
  const seMueve = async () => {
    const antes = await y()
    await page.waitForTimeout(500)
    return (await y()) !== antes
  }
  expect(await seMueve()).toBe(false)
  await dormido(page).scrollIntoViewIfNeeded()
  await expect.poll(seMueve).toBe(true)
  const [sueno, emocion] = [dormido(page).locator('img').first(), dormido(page).locator('img').last()]
  await expect(sueno).toBeVisible()
  await dormido(page).focus()
  await page.keyboard.press('Enter')
  await expect(emocion).toBeVisible()
  await expect(sueno).toBeHidden()
  await expect(sueno).toBeVisible({ timeout: 4000 })
})

test('con movimiento reducido no hay física ni botón de sacudir', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await abrir(page, [['a520', 1]])
  await adentro(page, 1)
  await expect(page.getByRole('button', { name: 'Sacudir la caja' })).toBeHidden()
})
