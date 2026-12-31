import { readFileSync } from 'node:fs'
import { expect, test, type Page, type Route } from '@playwright/test'
import type { Registro, RespuestaDeVerificar } from '../../src/compartido/tipos/consultas'
import { comparar, type Caja } from './comparar'

const diseno: Record<string, Record<string, Record<string, Caja>>> = JSON.parse(
  readFileSync(new URL('./caja.json', import.meta.url), 'utf8'),
)
const MUESTRA = '/muestra/catalogo'

const cajon = (page: Page) => page.getByRole('dialog', { name: 'Tu caja' })
const botonCaja = (page: Page) => page.getByRole('button', { name: /^Tu caja/ })
const tarjeta = (page: Page, nombre: string) =>
  page.getByRole('article').filter({ has: page.getByRole('heading', { name: nombre, exact: true }) })
const agregar = (page: Page, nombre: string) =>
  page.getByRole('button', { name: `Agregar a la caja: ${nombre}` }).click()
const renglon = (page: Page, nombre: string) => cajon(page).getByRole('listitem').filter({ hasText: nombre })
const preparar = async (page: Page) => {
  await botonCaja(page).click()
  await page.getByRole('button', { name: 'Preparar el mensaje' }).click()
}
const enlace = (page: Page) => page.getByRole('link', { name: 'Abrir WhatsApp' })

/** Abre la muestra con el servidor simulado. Devuelve lo que se registra. */
async function abrir(page: Page, verificar?: (r: Route) => Promise<void> | void, ruta = MUESTRA) {
  const registrado: Registro[] = []
  await page.route('**/api/publico/registro', (r) => {
    registrado.push(r.request().postDataJSON())
    return r.fulfill({ status: 204 })
  })
  await page.route('**/api/publico/verificar', verificar ?? ((r) => r.fulfill({ status: 503 })))
  await page.context().route('https://wa.me/**', (r) => r.fulfill({ body: 'WhatsApp' }))
  await page.goto(ruta)
  await page.evaluate(() => document.fonts.ready)
  return registrado
}
const responder = (lineas: RespuestaDeVerificar['lineas']) => (r: Route) =>
  r.fulfill({ json: { lineas, totalCentavos: 0 } satisfies RespuestaDeVerificar })

/** Toca el enlace y devuelve el texto con el que se abre WhatsApp. */
async function abrirWhatsapp(page: Page, tocar = () => enlace(page).click()) {
  const ventana = page.waitForEvent('popup')
  await tocar()
  const url = new URL((await ventana).url())
  expect(url.host).toBe('wa.me')
  return url.searchParams.get('text')!
}

for (const [ancho, alto] of [
  [1440, 810],
  [390, 844],
] as const)
  test(`como el diseño, ${ancho} px`, async ({ page }) => {
    await page.setViewportSize({ width: ancho, height: alto })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await abrir(page)
    const esperado = diseno[ancho]!
    await agregar(page, 'Acer ED320QR')
    await agregar(page, 'MSI Pro H610M-G')
    const acer = tarjeta(page, 'Acer ED320QR')
    const mas = acer.getByRole('button', { name: 'Agregar otro' })
    await mas.click()
    await comparar(
      esperado.tarjeta!,
      { cantidad: mas.locator('..'), menos: acer.getByRole('button', { name: 'Quitar uno' }), mas },
      acer,
    )

    await botonCaja(page).click()
    const primero = cajon(page).getByRole('listitem').first()
    await comparar(
      esperado.piezas!,
      {
        titulo: cajon(page).getByRole('heading'),
        renglon: primero,
        foto: primero.locator('img'),
        nombre: primero.locator('strong'),
        cantidad: primero.getByRole('button').first().locator('..'),
        segundo: cajon(page).getByRole('listitem').nth(1),
        total: cajon(page).locator('b'),
        preparar: page.getByRole('button', { name: 'Preparar el mensaje' }),
        nota: cajon(page).getByText('Aquí no se cobra nada.'),
      },
      cajon(page),
    )

    await page.getByRole('button', { name: 'Preparar el mensaje' }).click()
    const burbuja = cajon(page).getByText('Hola, Mero.')
    await comparar(
      esperado.mensaje!,
      {
        volver: page.getByRole('button', { name: 'Volver a la caja' }),
        cerrar: page.getByRole('button', { name: 'Cerrar la caja' }),
        titulo: cajon(page).getByRole('heading'),
        chat: burbuja.locator('..'),
        quien: burbuja.locator('xpath=preceding-sibling::p'),
        burbuja,
      },
      cajon(page),
    )
  })

const respuestas: [string, (r: Route) => Promise<void> | void][] = [
  ['caído', (r) => r.fulfill({ status: 503 })],
  ['con exceso de solicitudes', (r) => r.fulfill({ status: 429 })],
  ['sin conexión', (r) => r.abort()],
  ['que no contesta', () => {}],
  ['que contesta cualquier cosa', (r) => r.fulfill({ body: '<html>' })],
]
for (const [caso, verificar] of respuestas)
  test(`el pedido llega a WhatsApp con el servidor ${caso}`, async ({ page }) => {
    const errores: string[] = []
    page.on('pageerror', (e) => errores.push(e.message))
    await abrir(page, verificar)
    await page.route('**/api/publico/registro', (r) => r.abort())
    await agregar(page, 'Acer ED320QR')
    await preparar(page)
    expect(await abrirWhatsapp(page)).toMatch(
      /^Hola, Mero\. Quiero esta pieza:\n- Acer ED320QR \(\$279\.95\)\nTotal: \$279\.95\n¿Para cuándo me la consiguen\?\n\nCódigo: M-[2-9A-Z]{5}$/,
    )
    expect(errores).toEqual([])
  })

test('lo que se ve es lo que se envía y lo que se registra', async ({ page }) => {
  const registrado = await abrir(page)
  await agregar(page, 'MSI Pro MP251')
  await agregar(page, 'Logitech G910')
  await tarjeta(page, 'Logitech G910').getByRole('button', { name: 'Agregar otro' }).click()
  await expect(botonCaja(page)).toHaveAccessibleName('Tu caja, 3 productos')
  await preparar(page)
  const visto = await cajon(page).getByText('Hola, Mero.').textContent()
  expect(visto).toContain('- MSI Pro MP251 ($109.95)\n- 2 x Logitech G910 ($199.98)\nTotal: $309.93')

  // Con el teclado también.
  await enlace(page).focus()
  expect(await abrirWhatsapp(page, () => page.keyboard.press('Enter'))).toBe(visto)
  // Abrirlo otra vez es el mismo mensaje: mismo código e identificador.
  expect(await abrirWhatsapp(page)).toBe(visto)
  await expect.poll(() => registrado.length).toBe(3)
  const [inicio, consulta, repetida] = registrado
  expect(inicio).toMatchObject({ tipo: 'caja_iniciada' })
  expect(consulta).toEqual({
    tipo: 'consulta',
    via: 'caja',
    id: expect.stringMatching(/^[0-9a-f-]{36}$/),
    codigo: /M-.{5}$/.exec(visto!)![0],
    lineas: [
      { id: 'mp251', cantidad: 1 },
      { id: 'g910', cantidad: 2 },
    ],
  })
  expect(repetida).toEqual(consulta)

  // Al cambiar la caja, el mensaje es otro.
  await page.getByRole('button', { name: 'Volver a la caja' }).click()
  await cajon(page).getByRole('button', { name: 'Quitar uno de Logitech G910' }).click()
  await page.getByRole('button', { name: 'Preparar el mensaje' }).click()
  const otro = await cajon(page).getByText('Hola, Mero.').textContent()
  expect(/M-.{5}$/.exec(otro!)![0]).not.toBe(/M-.{5}$/.exec(visto!)![0])
})

test('avisa si un precio cambió o si algo se retiró, y corrige el mensaje', async ({ page }) => {
  await abrir(
    page,
    responder([
      { id: 'ed320', estado: 'cambio_precio', precioCentavos: 26000 },
      { id: 'h610', estado: 'retirado' },
    ]),
  )
  await agregar(page, 'Acer ED320QR')
  await agregar(page, 'MSI Pro H610M-G')
  await preparar(page)
  await expect(cajon(page).getByRole('status')).toContainText('Acer ED320QR ahora cuesta $260.00.')
  await expect(cajon(page).getByRole('status')).toContainText('MSI Pro H610M-G ya no está en el catálogo.')
  const mensaje = await abrirWhatsapp(page)
  expect(mensaje).toContain('- Acer ED320QR ($260.00)\nTotal: $260.00')
  expect(mensaje).not.toContain('H610M')

  await page.getByRole('button', { name: 'Volver a la caja' }).click()
  await expect(renglon(page, 'Acer ED320QR')).toContainText('Cambió desde que lo agregaste.')
  await expect(botonCaja(page)).toHaveText('Tu caja 1')
  const pregunta = await abrirWhatsapp(page, () =>
    renglon(page, 'MSI Pro H610M-G').getByRole('link', { name: 'Preguntar por él' }).click(),
  )
  expect(pregunta).toMatch(/^Hola, Mero\. Ando buscando: MSI Pro H610M-G\. ¿Lo consiguen\?\n\nCódigo: M-/)
  await cajon(page).getByRole('button', { name: 'Quitar MSI Pro H610M-G' }).click()
  await expect(cajon(page).getByRole('listitem')).toHaveCount(1)
})

test('si todo se retiró, vuelve a la caja y no ofrece enviar', async ({ page }) => {
  await abrir(page, responder([{ id: 'ed320', estado: 'retirado' }]))
  await agregar(page, 'Acer ED320QR')
  await preparar(page)
  await expect(renglon(page, 'Acer ED320QR')).toContainText('Lo sacamos del total.')
  await expect(page.getByRole('button', { name: 'Preparar el mensaje' })).toHaveCount(0)
  await expect(enlace(page)).toHaveCount(0)
})

test('se conserva al recargar, también lo que ya no está en el catálogo', async ({ page }) => {
  await abrir(page)
  await agregar(page, 'Acer ED320QR')
  await agregar(page, 'Logitech G910')
  await page.reload()
  await expect(botonCaja(page)).toHaveText('Tu caja 2')
  await page.goto(`${MUESTRA}?caso=vacio`)
  await expect(botonCaja(page)).toHaveText('Tu caja 0')
  await botonCaja(page).click()
  await expect(renglon(page, 'Logitech G910')).toContainText('ya no está en el catálogo')
})

test('una caja guardada rota o vieja no impide usar la página', async ({ page }) => {
  await abrir(page)
  for (const guardado of ['{', '[]', '{"lineas":[{"id":1}],"cambiada":1}']) {
    await page.evaluate((g) => localStorage.setItem('mero.caja.v1', g), guardado)
    await page.reload()
    await expect(botonCaja(page)).toHaveText('Tu caja 0')
  }
  await agregar(page, 'Acer ED320QR')
  await expect(botonCaja(page)).toHaveText('Tu caja 1')
})

test('dos pestañas comparten la caja', async ({ page, context }) => {
  await abrir(page)
  const otra = await context.newPage()
  await abrir(otra)
  await agregar(page, 'Acer ED320QR')
  await expect(botonCaja(otra)).toHaveText('Tu caja 1')
})

test('con el teclado: agregar, llegar al máximo, quitar y volver', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await abrir(page)
  await page.getByRole('button', { name: 'Agregar a la caja: Acer ED320QR' }).focus()
  await page.keyboard.press('Enter')
  const mas = tarjeta(page, 'Acer ED320QR').getByRole('button', { name: 'Agregar otro Acer ED320QR' })
  await expect(mas).toBeFocused()
  for (let i = 0; i < 10; i++) await page.keyboard.press('Enter')
  await expect(botonCaja(page)).toHaveText('Tu caja 9')
  await expect(mas).toBeFocused()

  await botonCaja(page).focus()
  await page.keyboard.press('Enter')
  await page.getByRole('button', { name: 'Preparar el mensaje' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Así llega el mensaje' })).toBeFocused()
  await page.getByRole('button', { name: 'Volver a la caja' }).focus()
  await page.keyboard.press('Enter')
  await expect(cajon(page).getByRole('heading', { name: 'Tu caja' })).toBeFocused()
  const menos = cajon(page).getByRole('button', { name: 'Quitar uno de Acer ED320QR' })
  await menos.focus()
  for (let i = 0; i < 9; i++) await page.keyboard.press('Enter')
  await expect(cajon(page).getByText('Todavía no hay nada aquí.')).toBeVisible()
  await expect(cajon(page).getByRole('heading', { name: 'Tu caja' })).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(botonCaja(page)).toBeFocused()
  await expect(page.getByRole('button', { name: 'Agregar a la caja: Acer ED320QR' })).toBeVisible()
})

test('la foto vuela a la caja y no deja restos', async ({ page }) => {
  await abrir(page)
  const foto = tarjeta(page, 'AMD Ryzen 5 2600').locator('img')
  await foto.scrollIntoViewIfNeeded()
  await agregar(page, 'AMD Ryzen 5 2600')
  await expect(page.locator('body > img')).toHaveCount(1)
  await expect(page.locator('body > img')).toHaveCount(0)
  await expect.poll(() => foto.getAttribute('style')).toBeFalsy()
  await expect.poll(() => botonCaja(page).getAttribute('style')).toBeFalsy()
})

test('se registra lo que se busca y no hay, una vez por término', async ({ page }) => {
  const registrado = await abrir(page)
  const buscar = page.getByRole('searchbox', { name: 'Buscar' })
  const terminos = () => registrado.flatMap((r) => (r.tipo === 'busqueda_sin_resultado' ? [r.termino] : []))
  await buscar.pressSequentially('Silla gámer', { delay: 30 })
  await expect.poll(terminos, { timeout: 4000 }).toEqual(['silla gamer'])
  await buscar.fill('')
  await buscar.fill('silla gamer')
  await page.waitForTimeout(1800)
  expect(terminos()).toEqual(['silla gamer'])
})

test('contacto y «¿Otro modelo?» llevan código y se registran con su vía', async ({ page }) => {
  const registrado = await abrir(page)
  const monitores = page.getByRole('region', { name: 'Gabinetes y fuentes' })
  expect(await abrirWhatsapp(page, () => monitores.getByRole('link').click())).toMatch(
    /^Hola, Mero\. Ando buscando un gabinete o una fuente\. ¿Qué me recomiendan\?\n\nCódigo: M-/,
  )
  expect(await abrirWhatsapp(page, () => page.getByRole('link', { name: /^Escribir al/ }).click())).toMatch(
    /^Hola Mero, ando buscando una pieza\.\n\nCódigo: M-/,
  )
  await expect.poll(() => registrado.length).toBe(2)
  expect(registrado).toMatchObject([{ via: 'otro_modelo', categoriaId: 'gabinetes' }, { via: 'contacto' }])
})
