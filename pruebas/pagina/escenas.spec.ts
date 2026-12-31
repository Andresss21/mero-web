import { expect, test, type Page } from '@playwright/test'
import { escenas } from '../../src/componentes/publico/catalogo/escenas'
import { sinRegistrar } from './comparar'

const MUESTRA = '/muestra/catalogo'
const abrir = async (page: Page, ruta = MUESTRA) => {
  await sinRegistrar(page)
  await page.goto(ruta)
}
const escena = (page: Page, categoria: string) =>
  page.getByRole('region', { name: categoria, exact: true }).locator('[data-escena]')
const parte = (page: Page, categoria: string, cual: string) =>
  escena(page, categoria).locator(`[data-parte=${cual}]`)

/** Encendida, y sin nada debajo. */
async function armada(page: Page, categoria: string) {
  await expect(parte(page, categoria, 'final')).toHaveCSS('opacity', '1')
  await expect(parte(page, categoria, 'pieza').first()).toHaveCSS('visibility', 'hidden')
  await expect(parte(page, categoria, 'final')).toHaveCSS('visibility', 'visible')
}

for (const [forma, ancho, ids] of [
  ['celular', 390, ['']],
  ['computadora', 1440, ['']],
  ['pantalla grande', 1920, ['']],
  ['categoría sola', 1440, Object.keys(escenas)],
] as const)
  test(`las piezas que caen vienen desde fuera del panel: ${forma}`, async ({ page }) => {
    test.setTimeout(60_000)
    await page.setViewportSize({ width: ancho, height: 1000 })
    for (const id of ids) {
      await page.goto('about:blank')
      await abrir(page, `${MUESTRA}#${id}`)
      const todas = page.locator('[data-escena]')
      await expect(todas).toHaveCount(id ? 1 : 8)
      for (const [i, panel] of (await todas.all()).entries()) {
        const nombre = id || Object.keys(escenas)[i]!
        await panel.scrollIntoViewIfNeeded()
        // Que termine la caída de entrada, para mirar otra desde el comienzo.
        await expect
          .poll(() => panel.locator('[data-parte=pieza]').last().getAttribute('style'))
          .toMatch(/translate\(0(px|%), 0(px|%)\)/)
        const seAsoman = await panel.evaluate(
          asomadas,
          escenas[nombre]!.piezas.map((p) => !!p.y),
        )
        expect.soft(seAsoman, nombre).toEqual([])
      }
    }
  })

/** Repite la caída y dibuja cada pieza donde aparece. Devuelve las que ya se ven dentro del panel. */
async function asomadas(panel: Element, caen: boolean[]) {
  const piezas = [...panel.querySelectorAll<HTMLImageElement>('[data-parte=pieza]')]
  const visible = (p: Element) => getComputedStyle(p).visibility === 'visible'
  const cuadro = () => new Promise(requestAnimationFrame)
  const limite = performance.now() + 5000
  const hasta = async (listo: () => boolean) => {
    while (!listo()) {
      if (performance.now() > limite) throw new Error('la pieza no apareció')
      await cuadro()
    }
  }
  panel.dispatchEvent(new MouseEvent('click'))
  await hasta(() => !visible(piezas.at(-1)!) || piezas.length === 1)
  const lienzo = document.createElement('canvas')
  lienzo.width = panel.clientWidth
  lienzo.height = panel.clientHeight
  const c = lienzo.getContext('2d', { willReadFrequently: true })!
  const mesa = panel.firstElementChild as HTMLElement
  const { width: w, height: h, x, y } = mesa.getBoundingClientRect()
  const borde = panel.getBoundingClientRect()
  const inicios: string[] = []
  for (const p of piezas) {
    await hasta(() => visible(p) && !/translate\(0(px|%), 0(px|%)\)/.test(p.style.transform))
    inicios.push(getComputedStyle(p).transform)
  }
  return piezas.flatMap((p, i) => {
    if (!caen[i]) return []
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.clearRect(0, 0, lienzo.width, lienzo.height)
    c.translate(x - borde.x + w / 2, y - borde.y + h / 2)
    const m = new DOMMatrix(inicios[i])
    c.transform(m.a, m.b, m.c, m.d, m.e, m.f)
    c.drawImage(p, -w / 2, -h / 2, w, h)
    const puntos = c.getImageData(0, 0, lienzo.width, lienzo.height).data
    const adentro = puntos.filter((v, k) => k % 4 === 3 && v > 40).length
    return adentro ? [`${p.src.split('/').at(-1)}: ${adentro} px`] : []
  })
}

test('se arma al entrar en pantalla y otra vez al tocarla', async ({ page }) => {
  await abrir(page)
  const final = parte(page, 'Redes y WiFi', 'final')
  await expect(final).toHaveCSS('visibility', 'hidden')
  await escena(page, 'Redes y WiFi').scrollIntoViewIfNeeded()
  await armada(page, 'Redes y WiFi')
  await escena(page, 'Redes y WiFi').click()
  await expect(final).toHaveCSS('visibility', 'hidden')
  await armada(page, 'Redes y WiFi')
})

test('si una imagen no carga, la escena igual se arma', async ({ page }) => {
  await page.route('**/gpu_p1.webp', (r) => r.abort())
  await abrir(page)
  await escena(page, 'Tarjetas gráficas').scrollIntoViewIfNeeded()
  await armada(page, 'Tarjetas gráficas')
})

test('con movimiento reducido se ve armada y no descarga las piezas', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const pedidas: string[] = []
  page.on('request', (r) => pedidas.push(r.url()))
  await abrir(page)
  await escena(page, 'Tarjetas gráficas').scrollIntoViewIfNeeded()
  await expect(parte(page, 'Tarjetas gráficas', 'final')).toBeVisible()
  await expect(parte(page, 'Tarjetas gráficas', 'pieza')).toBeHidden()
  // Procesadores no tiene imagen final: quedan la base y la pieza.
  await expect(parte(page, 'Procesadores', 'pieza')).toBeVisible()
  await expect.poll(() => pedidas.some((u) => u.endsWith('/gpu_fin.webp'))).toBe(true)
  expect(pedidas.filter((u) => /gpu_(0|p1)\.webp/.test(u))).toEqual([])
})

test('al ir a otra página y volver, se arma de nuevo', async ({ page }) => {
  const errores: string[] = []
  page.on('pageerror', (e) => errores.push(e.message))
  await abrir(page)
  await escena(page, 'Placas madre').scrollIntoViewIfNeeded()
  // En plena caída.
  await page.getByRole('link', { name: 'Mero, inicio' }).first().click()
  await expect(page).toHaveURL(/\/$/)
  await page.goBack()
  await escena(page, 'Placas madre').scrollIntoViewIfNeeded()
  await armada(page, 'Placas madre')
  expect(errores).toEqual([])
})
