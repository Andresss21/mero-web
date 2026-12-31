import { createHmac } from 'node:crypto'
import { readFileSync } from 'node:fs'
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Locator, type Page } from '@playwright/test'

/** Medidas tomadas del diseño: `[x, y, ancho, alto]` de cada pieza en la pantalla, en píxeles. */
const diseno: Record<string, Record<string, number[]>> = JSON.parse(
  readFileSync(new URL('./panel-diseno.json', import.meta.url), 'utf8'),
)
const COMPUTADORA = { width: 1440, height: 900 }
const CELULAR = { width: 390, height: 844 }

/** `subido`: lo que falta encima de una pieza porque su pantalla todavía no existe. */
async function comparar(page: Page, piezas: Record<string, Locator>, subido = 0) {
  const ancho = page.viewportSize()!.width
  for (const [nombre, pieza] of Object.entries(piezas)) {
    const c = (await pieza.boundingBox())!
    const [x, y, w, h] = diseno[ancho]![nombre]!
    const lejos = [c.x - x!, c.y - (y! - subido), c.width - w!, c.height - h!].map(Math.abs)
    expect(Math.max(...lejos), `${nombre} en ${ancho}: ${JSON.stringify(c)}`).toBeLessThanOrEqual(2)
  }
}

async function esAccesible(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.html).join(' ')}`)).toEqual([])
}

/** Lo que mostraría la aplicación de códigos (RFC 6238). */
function codigoDe(clave: string) {
  const bits = [...clave].map((c) =>
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c).toString(2).padStart(5, '0'),
  )
  const bytes = bits.join('').match(/.{8}/g)!
  const paso = Buffer.alloc(8)
  paso.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)))
  const firma = createHmac('sha1', Buffer.from(bytes.map((b) => parseInt(b, 2))))
    .update(paso)
    .digest()
  const numero = firma.readUInt32BE(firma.at(-1)! & 15) & 0x7fffffff
  return String(numero % 1_000_000).padStart(6, '0')
}

test('las pantallas de acceso miden lo mismo que el diseño', async ({ page }) => {
  for (const tamano of [COMPUTADORA, CELULAR]) {
    await page.setViewportSize(tamano)
    await page.goto('/panel/entrar')
    await page.evaluate(() => document.fonts.ready)
    await comparar(page, {
      tarjeta: page.locator('main > div'),
      logo: page.getByRole('img', { name: 'Mero' }),
      título: page.getByRole('heading', { level: 1 }),
      correo: page.getByLabel('Correo'),
      contraseña: page.getByLabel('Contraseña'),
      botón: page.getByRole('button', { name: 'Iniciar sesión' }),
      gato: page.locator('main > img'),
    })
    await esAccesible(page)
  }
})

test('entrar, activar el segundo factor y moverse por el panel, solo con teclado', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  const teclado = page.keyboard
  const clave = crypto.randomUUID()
  const correo = 'panel@mero.test'

  await page.goto(process.env.PRUEBA_INVITACION_PANEL!)
  await esAccesible(page)
  await page.getByLabel('Contraseña', { exact: true }).focus()
  await teclado.type(clave)
  await teclado.press('Tab')
  await teclado.type('una distinta que no es')
  await teclado.press('Enter')
  await expect(page.getByText('Las contraseñas no son iguales.')).toBeVisible()
  await teclado.press('ControlOrMeta+a')
  await teclado.type(clave)
  await teclado.press('Enter')
  await expect(page.getByText('La contraseña quedó guardada.')).toBeVisible()

  const entrar = async () => {
    await page.goto('/panel/entrar')
    await page.getByLabel('Correo').focus()
    await teclado.type(correo)
    await teclado.press('Tab')
    await teclado.type(clave)
    await teclado.press('Enter')
  }
  await entrar()
  await expect(page).toHaveURL('/panel')

  // El menú, en computadora.
  await page.setViewportSize(COMPUTADORA)
  const menu = page.getByRole('complementary')
  const inicio = menu.getByRole('link', { name: 'Inicio', exact: true })
  await expect(inicio).toHaveAttribute('aria-current', 'page')
  await comparar(page, {
    menu,
    'logo del menú': menu.getByRole('img'),
    'cerrar sesión': menu.getByRole('button', { name: 'Cerrar sesión' }),
  })
  // Falta «Agregar producto», que llega con la ficha: 44 px y su separación de 18.
  await comparar(page, { sección: inicio }, 62)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await esAccesible(page)

  // La hoja, en celular: Escape la cierra y el foco vuelve al botón.
  await page.setViewportSize(CELULAR)
  await expect(menu).toBeHidden()
  await comparar(page, { barra: page.getByRole('navigation', { name: 'Principal' }) })
  const abrir = page.getByRole('button', { name: 'Menú' })
  // Se abre antes de que lleguen los datos: lo que se toca durante la carga no se pierde.
  await page.reload({ waitUntil: 'commit' })
  await abrir.focus()
  await teclado.press('Enter')
  const hoja = page.getByRole('dialog', { name: 'Menú' })
  await expect(page.locator('main h1')).toBeAttached()
  await comparar(page, { 'logo de la hoja': hoja.getByRole('img', { name: 'Mero' }) })
  await comparar(page, { 'sección de la hoja': hoja.getByRole('link', { name: 'Inicio' }) }, 60)
  await esAccesible(page)
  await teclado.press('Escape')
  await expect(hoja).toBeHidden()
  await expect(abrir).toBeFocused()

  // Alta del segundo factor.
  await page.goto('/panel/segundo-factor')
  await page.getByLabel('Contraseña').focus()
  await teclado.type(clave)
  await teclado.press('Enter')
  const secreto = /secret=([A-Z2-7]+)/.exec(
    (await page.getByRole('link', { name: 'abrir en este dispositivo' }).getAttribute('href'))!,
  )![1]!
  await esAccesible(page)
  await page.getByRole('button', { name: 'Copiar los códigos' }).press('Enter')
  await expect(page.getByRole('status')).toContainText('Se copiaron')
  const respaldo = (await page.evaluate(() => navigator.clipboard.readText())).split('\n')
  expect(respaldo).toHaveLength(10)
  await page.getByLabel('Código de la aplicación').focus()
  await teclado.type(codigoDe(secreto))
  await teclado.press('Enter')
  await expect(page).toHaveURL('/panel')

  const salir = async () => {
    await abrir.press('Enter')
    await hoja.getByRole('button', { name: 'Cerrar sesión' }).press('Enter')
    await expect(page).toHaveURL('/panel/entrar')
  }

  // Con la aplicación: el campo del código ya tiene el foco.
  await salir()
  await entrar()
  await expect(page.getByLabel('Código de la aplicación')).toBeFocused()
  await esAccesible(page)
  await teclado.type(codigoDe(secreto))
  await teclado.press('Enter')
  await expect(page).toHaveURL('/panel')

  // Con un código de respaldo.
  await salir()
  await entrar()
  await page.getByRole('button', { name: 'Usar un código de respaldo' }).press('Enter')
  await expect(page.getByLabel('Código de respaldo')).toBeFocused()
  await teclado.type(respaldo[0]!)
  await teclado.press('Enter')
  await expect(page).toHaveURL('/panel')
})
