import { globSync, readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { ENCABEZADOS } from '../../encabezados'

const PRIVADO =
  /costo_?centavos|envio_?centavos|regla_?id|valor_?propio|unidades"|73137\d\d|Escondid[oa]|producto_costos|reglas_precio/i

/** Abre una página y reúne lo que recibe el navegador y lo que la política de contenido bloquea. */
async function abrir(page: Page, ruta: string) {
  const bloqueos: string[] = []
  const recibido: Promise<string>[] = []
  page.on('console', (m) => {
    // El ícono del sitio lo pone la página.
    if (m.type() === 'error' && !m.location().url.endsWith('/favicon.ico')) bloqueos.push(m.text())
  })
  page.on('pageerror', (e) => bloqueos.push(e.message))
  page.on('response', (r) => {
    if (/html|javascript|json|x-component|css/.test(r.headers()['content-type'] ?? ''))
      recibido.push(r.text().catch(() => ''))
  })
  await page.goto(ruta, { waitUntil: 'networkidle' })
  return { bloqueos, textos: await Promise.all(recibido) }
}

for (const ruta of ['/', '/panel/entrar', '/api/publico/verificar', '/no-existe'])
  test(`encabezados de ${ruta}`, async ({ request }) => {
    const r = await request.get(ruta)
    for (const { key, value } of ENCABEZADOS) expect(r.headers()[key.toLowerCase()], key).toBe(value)
    expect(r.headers()['x-powered-by']).toBeUndefined()
  })

test('la página funciona con la política de contenido y no recibe datos privados', async ({
  page,
  request,
}) => {
  const { bloqueos, textos } = await abrir(page, '/')
  expect(bloqueos).toEqual([])
  await expect(page.getByText('Acer ED320QR')).toBeVisible()
  // La navegación interna de Next.js pide otra versión de la misma página.
  textos.push(await (await request.get('/', { headers: { RSC: '1' } })).text())
  expect(textos.length).toBeGreaterThan(3)
  for (const texto of textos) expect(PRIVADO.exec(texto)?.[0]).toBeUndefined()
})

test('ninguna clave queda en lo que descarga el navegador', () => {
  const archivos = globSync('.next/static/**/*.{js,css,json,map}')
  expect(archivos.length).toBeGreaterThan(5)
  for (const archivo of archivos) {
    const texto = readFileSync(archivo, 'utf8')
    for (const secreto of process.env.PRUEBA_SECRETOS!.split(','))
      expect(texto.includes(secreto), archivo).toBe(false)
    expect(texto, archivo).not.toMatch(/postgres(ql)?:\/\/|BETTER_AUTH_SECRETS|BLOB_READ_WRITE_TOKEN/)
  }
})

test('sin sesión, el panel lleva a iniciar sesión y no envía datos', async ({ page }) => {
  const { textos } = await abrir(page, '/panel')
  await expect(page).toHaveURL('/panel/entrar')
  for (const texto of textos) expect(texto).not.toMatch(/73137\d\d|Escondid[oa]|Acer ED320QR/)
})

test('un cambio en el panel se ve en la siguiente carga de la página, y deshacerlo también', async ({
  page,
  context,
}) => {
  const clave = crypto.randomUUID()
  const { bloqueos } = await abrir(page, process.env.PRUEBA_INVITACION!)
  await page.getByLabel(/^Contraseña/).fill(clave)
  await page.getByLabel('Repetir la contraseña').fill(clave)
  await page.getByRole('button', { name: 'Guardar contraseña' }).click()
  await page.getByRole('link', { name: 'Iniciar sesión' }).click()
  await page.getByLabel('Correo').fill('prueba@mero.test')
  await page.getByLabel('Contraseña').fill(clave)
  await page.getByRole('button', { name: 'Iniciar sesión' }).click()

  const publica = await context.newPage()
  const precio = async () => {
    await publica.goto('/')
    return publica.getByRole('listitem').filter({ hasText: 'Acer ED320QR' }).textContent()
  }
  expect(await precio()).toContain('$279.95')

  await page.getByRole('link', { name: 'Descuentos' }).click()
  await page.getByLabel('Descuento ($)').fill('1')
  await page.getByRole('button', { name: /Acer ED320QR/ }).click()
  await page.getByRole('button', { name: 'Aplicar descuento' }).click()
  await expect(page.getByText('Descuento en 1 producto')).toBeVisible()
  expect(await precio()).toContain('$278.95')

  await page.getByRole('button', { name: 'Deshacer' }).click()
  await expect(page.getByText('Se deshizo')).toBeVisible()
  expect(await precio()).toContain('$279.95')
  expect(bloqueos).toEqual([])
})
