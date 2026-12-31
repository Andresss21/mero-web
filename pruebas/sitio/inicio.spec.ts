import { statSync } from 'node:fs'
import { expect, test } from '@playwright/test'

const KB = 1024

// Metas del plan, con una conexión 4G lenta y un procesador cuatro veces más lento.
test('en un celular modesto aparece pronto, no salta y sin video pesa poco', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Network.enable')
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 150,
    downloadThroughput: (1600 * KB) / 8,
    uploadThroughput: (750 * KB) / 8,
  })
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 })
  const rutas = new Map<string, string>()
  const pesos = new Map<string, number>()
  cdp.on('Network.requestWillBeSent', (e) => rutas.set(e.requestId, e.request.url))
  // De los videos informa solo una parte, y el freno de red no los alcanza.
  cdp.on('Network.dataReceived', (e) =>
    pesos.set(e.requestId, (pesos.get(e.requestId) ?? 0) + e.encodedDataLength),
  )
  await page.addInitScript(() => {
    const medidas = { principal: 0, saltos: 0 }
    Object.assign(window, { medidas })
    new PerformanceObserver((l) => (medidas.principal = l.getEntries().at(-1)!.startTime)).observe({
      type: 'largest-contentful-paint',
      buffered: true,
    })
    new PerformanceObserver((l) => {
      for (const e of l.getEntries() as (PerformanceEntry & { value: number })[]) medidas.saltos += e.value
    }).observe({ type: 'layout-shift', buffered: true })
  })
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Saludar a Mero' }).first()).toBeVisible({ timeout: 20_000 })
  await page.waitForTimeout(1500)

  const { principal, saltos } = await page.evaluate(
    () => (window as unknown as { medidas: { principal: number; saltos: number } }).medidas,
  )
  // El navegador adelanta imágenes que están más abajo: no son de la primera pantalla.
  const deAbajo = await page.locator('img').evaluateAll((l: HTMLImageElement[]) => {
    const arriba = l.filter((i) => i.getBoundingClientRect().top < innerHeight).map((i) => i.currentSrc)
    return l.map((i) => i.currentSrc).filter((url) => !arriba.includes(url))
  })
  const sumar = (cuenta: (url: string) => boolean) =>
    [...pesos].reduce((n, [id, peso]) => n + (cuenta(rutas.get(id)!) ? peso : 0), 0) / KB
  const adelantado = sumar((url) => deAbajo.includes(url))
  const sinVideo = sumar((url) => !url.endsWith('.mp4') && !deAbajo.includes(url))
  const detalle = [...pesos].map(([id, n]) => [new URL(rutas.get(id)!).pathname, Math.round(n / KB)] as const)
  const resumen = [
    `Contenido principal: ${Math.round(principal)} ms. Saltos: ${saltos.toFixed(3)}.`,
    `Sin video: ${Math.round(sinVideo)} KB. De más abajo: ${Math.round(adelantado)} KB.`,
    ...detalle.sort((a, b) => b[1] - a[1]).map(([ruta, kb]) => `${kb} KB ${ruta}`),
  ].join('\n')
  await info.attach('medidas', { body: resumen, contentType: 'text/plain' })
  if (process.env.VER_MEDIDAS) console.log(resumen)
  expect.soft(principal).toBeLessThan(2500)
  expect.soft(saltos).toBeLessThan(0.1)
  expect.soft(sinVideo).toBeLessThan(700)
  // Con buena conexión, los dos videos llegan enteros.
  const videos = ['arma', 'prende'].map((v) => statSync(`public/publico/inicio/${v}.mp4`).size / KB)
  expect.soft(videos[0]! + videos[1]!).toBeLessThan(2.5 * KB)
})

test('la física de la caja se descarga al acercarse, no al entrar', async ({ page }) => {
  const conFisica: string[] = []
  page.on('response', async (r) => {
    if (r.url().endsWith('.js') && (await r.text().catch(() => '')).includes('positionImpulse'))
      conFisica.push(r.url())
  })
  await page.goto('/', { waitUntil: 'networkidle' })
  expect(conFisica).toEqual([])
  await page.getByRole('region', { name: 'Tu pedido' }).scrollIntoViewIfNeeded()
  await expect.poll(() => conFisica.length).toBe(1)
})

test('si la física no carga, las piezas quedan acomodadas en la caja', async ({ page }) => {
  let bloqueada = false
  await page.route('**/*.js', async (r) => {
    const respuesta = await r.fetch()
    if (!(await respuesta.text()).includes('positionImpulse')) return r.fulfill({ response: respuesta })
    bloqueada = true
    return r.abort()
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Agregar a la caja: Acer ED320QR' }).focus()
  await page.keyboard.press('Enter')
  const monton = page.locator('[data-parte=monton]')
  await monton.scrollIntoViewIfNeeded()
  await expect(monton).not.toHaveAttribute('data-fisica')
  expect(bloqueada).toBe(true)
  await expect(monton.locator('img')).toBeVisible()
  await expect(monton.locator('img')).toBeInViewport()
})

test('lo que no existe responde 404, y esa página no viaja en el panel', async ({ page, request }) => {
  expect((await page.goto('/no-existe'))!.status()).toBe(404)
  await expect(page.getByRole('heading', { level: 1, name: 'Esta página no existe' })).toBeVisible()
  expect(await (await request.get('/panel/entrar')).text()).not.toContain('Esta página no existe')
})
