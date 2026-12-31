import { expect, test } from '@playwright/test'

test('un pedido completo: catálogo, precios verificados, WhatsApp y registro', async ({ page, context }) => {
  await context.route('https://wa.me/**', (r) => r.fulfill({ body: 'WhatsApp' }))
  const errores: string[] = []
  page.on('console', (m) => m.type() === 'error' && errores.push(m.text()))
  page.on('pageerror', (e) => errores.push(e.message))
  const respuesta = (ruta: string) => page.waitForResponse((r) => r.url().endsWith(ruta))

  await page.goto('/catalogo')
  const iniciada = respuesta('/registro')
  await page.getByRole('button', { name: 'Agregar a la caja: Acer ED320QR' }).click()
  expect((await iniciada).status()).toBe(204)

  await page.getByRole('button', { name: /^Tu caja/ }).click()
  const verificada = respuesta('/verificar')
  await page.getByRole('button', { name: 'Preparar el mensaje' }).click()
  expect(await (await verificada).json()).toMatchObject({
    lineas: [{ estado: 'vigente', precioCentavos: 27995 }],
    totalCentavos: 27995,
  })

  const ventana = page.waitForEvent('popup')
  const registrada = respuesta('/registro')
  await page.getByRole('link', { name: 'Abrir WhatsApp' }).click()
  const url = new URL((await ventana).url())
  expect(url.pathname).toBe('/50370000000')
  expect(url.searchParams.get('text')).toContain('- Acer ED320QR ($279.95)\nTotal: $279.95')
  expect((await registrada).status()).toBe(204)
  expect(errores).toEqual([])
})
