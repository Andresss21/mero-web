import { rm } from 'node:fs/promises'
import { join } from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import sharp from 'sharp'
import { abrirPanel, aviso, boton, enLaPagina, esAccesible } from './apoyo'

const escoger = (page: Page, buffer: Buffer, mimeType = 'image/jpeg') =>
  page.getByLabel(/^(Subir|Cambiar la) foto$/).setInputFiles({ name: 'foto', mimeType, buffer })
const miniatura = (page: Page) => page.getByAltText('Foto actual')
const enPuntos = (page: Page) =>
  miniatura(page).evaluate(async (img: HTMLImageElement) => {
    await img.decode()
    const c = Object.assign(document.createElement('canvas'), {
      width: img.naturalWidth,
      height: img.naturalHeight,
    })
    const pincel = c.getContext('2d')!
    pincel.drawImage(img, 0, 0)
    return { ancho: c.width, alto: c.height, esquina: pincel.getImageData(1, 1, 1, 1).data[3] }
  })

const producto = sharp('public/ejemplo/g305-1200.webp')
/** Como la mandaría un proveedor: sobre blanco y con márgenes. */
const sobreBlanco = () =>
  producto
    .clone()
    .extend({ top: 200, bottom: 200, left: 300, right: 300, background: '#fff' })
    .flatten({ background: '#fff' })
    .jpeg({ quality: 92 })
    .toBuffer()

test('agregar un producto con foto y marca nueva, aunque falle la conexión a mitad', async ({ browser }) => {
  const page = await abrirPanel(browser, '/panel')
  // Lo subido después de compilar no lo sirve `next start`: en Vercel sale del almacén de fotos.
  await page
    .context()
    .route('**/local/fotos/*', (r) =>
      r.fulfill({ path: join('public', new URL(r.request().url()).pathname) }),
    )
  const subidas: string[] = []
  page.on('response', async (r) => {
    if (r.url().endsWith('/api/panel/fotos')) {
      const { datos } = await r.json()
      subidas.push(datos.grande, datos.chica)
    }
  })

  try {
    await page
      .getByRole('main')
      .getByRole('link', { name: /Agregar un producto/ })
      .click()
    await expect(page.getByRole('heading', { name: '¿Qué producto es?' })).toBeVisible()
    await escoger(page, await sobreBlanco())
    await expect(page.getByText('Se quitó el fondo. Conviene revisar los bordes.')).toBeVisible()
    const { width, height } = await producto.metadata()
    const recortada = await enPuntos(page)
    expect(recortada.esquina).toBe(0)
    // Sin márgenes: la proporción es la del producto, no la de la foto.
    expect(recortada.ancho / recortada.alto).toBeCloseTo(width! / height!, 1)
    expect(subidas).toEqual([])
    await esAccesible(page)

    await boton(page, 'Usar la foto original').click()
    expect((await enPuntos(page)).esquina).toBe(255)
    await boton(page, 'Usar la foto sin fondo').click()

    await page.getByLabel('Nombre').fill('Ratón de prueba')
    await boton(page, 'Siguiente').click()
    await page.getByLabel('Marca').fill('Marca con foto')
    await page.getByLabel('Categoría').selectOption('Periféricos')
    await boton(page, 'Siguiente').click()
    await page.getByLabel('Precio de venta ($)').fill('42.50')
    await boton(page, 'Siguiente').click()

    // La foto sube, pero el producto no llega. Al reintentar no se sube otra vez.
    await page.route('**/panel/producto/nuevo', (r) =>
      r.request().method() === 'POST' ? r.abort() : r.continue(),
    )
    await boton(page, 'Guardar y publicar').click()
    await expect(page.getByText(/No se pudo guardar/)).toBeVisible()
    await page.unroute('**/panel/producto/nuevo')
    await boton(page, 'Guardar y publicar').click()
    await expect(page).toHaveURL('/panel/pagina')
    await expect(aviso(page)).toContainText('Se agregó Ratón de prueba')
    expect(subidas).toHaveLength(2)

    expect(await enLaPagina(page, 'Ratón de prueba')).toContain('$42')
    const publica = await page.context().newPage()
    await publica.goto('/catalogo')
    await publica.getByRole('searchbox').fill('Ratón de prueba')
    const foto = publica.getByRole('article').getByRole('img').first()
    await expect(foto).toHaveAttribute('src', subidas[1]!)
    await expect.poll(() => foto.evaluate((i: HTMLImageElement) => i.naturalWidth)).toBeGreaterThan(300)

    // El formulario queda vacío para el siguiente.
    await page.getByRole('complementary').getByRole('link', { name: 'Agregar producto' }).click()
    await expect(page.getByLabel('Nombre')).toHaveValue('')
    await expect(miniatura(page)).toHaveCount(0)
  } finally {
    await Promise.all(subidas.map((ruta) => rm(join('public', ruta), { force: true })))
  }
})

test('cada foto dice qué pasó con su fondo', async ({ browser }) => {
  const page = await abrirPanel(browser, '/panel')
  await page
    .getByRole('main')
    .getByRole('link', { name: /Agregar un producto/ })
    .click()
  await escoger(page, Buffer.from('esto no es una foto'))
  await expect(page.getByText('No se pudo abrir la foto. Se admiten JPG, PNG y WebP.')).toBeVisible()

  await escoger(page, await producto.clone().png().toBuffer(), 'image/png')
  await expect(page.getByText('La foto ya venía sin fondo.')).toBeVisible()
  await expect(boton(page, 'Usar la foto original')).toHaveCount(0)

  // Una foto de lado, con un fondo variado: se endereza, se reduce y se usa entera.
  const ruido = { type: 'gaussian', mean: 128, sigma: 60 } as const
  const mesa = await sharp({
    create: { width: 2400, height: 1200, channels: 3, background: '#888', noise: ruido },
  })
    .withMetadata({ orientation: 6 })
    .jpeg({ quality: 95 })
    .toBuffer()
  await escoger(page, mesa)
  await expect(page.getByText(/No se pudo separar el fondo/)).toBeVisible()
  expect(await enPuntos(page)).toEqual({ ancho: 600, alto: 1200, esquina: 255 })

  await page.setViewportSize({ width: 390, height: 3000 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  await esAccesible(page)
  // Lo descartado no vuelve: ni la foto, ni el paso, ni la vista.
  await page.getByText('Caja', { exact: true }).click()
  await boton(page, 'Siguiente').click()
  await page.getByRole('link', { name: 'Volver' }).click()
  await boton(page, 'Salir sin guardar').click()
  await expect(page).toHaveURL('/panel/pagina')
  await boton(page, 'Menú').click()
  await page.getByRole('dialog').getByRole('link', { name: 'Agregar producto' }).click()
  await expect(page.getByRole('heading', { name: '¿Qué producto es?' })).toBeVisible()
  await expect(miniatura(page)).toHaveCount(0)
  await expect(page.getByRole('radio', { name: 'Catálogo' })).toBeChecked()
})
