import { expect, test } from '@playwright/test'
import sharp from 'sharp'
import { abrirPanel, esAccesible } from './apoyo'

test('el panel se puede instalar; la página pública no', async ({ browser, page: publica }) => {
  const page = await abrirPanel(browser, '/panel/ajustes')
  await expect(page.getByRole('heading', { name: 'Instalar en el celular o la computadora' })).toBeVisible()
  await esAccesible(page)

  // Lo que entendió el navegador, no lo que dice el archivo.
  const cdp = await page.context().newCDPSession(page)
  const { errors, data } = await cdp.send('Page.getAppManifest')
  expect(errors).toEqual([])
  const manifiesto = JSON.parse(data!)
  expect(manifiesto).toMatchObject({ start_url: '/panel', scope: '/panel', display: 'standalone' })
  for (const { src, sizes } of manifiesto.icons) {
    const { width, height } = await sharp(await (await page.request.get(src)).body()).metadata()
    expect(`${width}x${height}`).toBe(sizes)
  }
  // Una ventana de pruebas no puede instalar nada: ese es el único reparo que se admite.
  const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors')
  expect(installabilityErrors.map((e) => e.errorId).filter((id) => id !== 'in-incognito')).toEqual([])

  await publica.goto('/')
  await expect(publica.locator('link[rel="manifest"]')).toHaveCount(0)
})
