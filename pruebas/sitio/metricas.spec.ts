import { expect, test, type Page } from '@playwright/test'
import { crearCodigo } from '@/compartido/funciones/codigo'
import { abrirPanel, aviso, boton, enLaPagina, esAccesible } from './apoyo'

const bloque = (page: Page, titulo: RegExp) =>
  page.locator('section').filter({ has: page.getByRole('heading', { level: 2, name: titulo }) })

test('las métricas cuentan un mensaje nuevo y proponen qué rotar', async ({ browser }) => {
  const page = await abrirPanel(browser, '/panel')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await page.getByRole('link', { name: 'Métricas' }).first().click()
  const titulo = page.getByRole('heading', { name: /mensajes en cuatro semanas/ })
  const total = async () => parseInt(await titulo.innerText())
  await expect(titulo).toBeVisible()
  const antes = await total()
  const semanas = await bloque(page, /mensajes en cuatro/)
    .locator('li strong')
    .allInnerTexts()
  expect(semanas).toHaveLength(4)
  expect(semanas.reduce((suma, n) => suma + Number(n), 0)).toBe(antes)
  // Cada barra mide lo que le toca: la más alta es la de la semana con más mensajes.
  const altos = await bloque(page, /mensajes en cuatro/)
    .locator('li span span')
    .evaluateAll((barras) => barras.map((b) => b.getBoundingClientRect().height))
  const mayor = Math.max(...semanas.map(Number))
  expect(Math.max(...altos)).toBeGreaterThan(100)
  altos.forEach((alto, i) => expect(alto / Math.max(...altos)).toBeCloseTo(Number(semanas[i]) / mayor, 1))
  await esAccesible(page)

  const codigo = crearCodigo()
  const r = await page.request.post('/api/publico/registro', {
    headers: { Origin: 'http://localhost:3100' },
    data: {
      tipo: 'consulta',
      id: crypto.randomUUID(),
      codigo,
      via: 'presupuesto',
      busca: 'un monitor',
      uso: 'programar',
      montoCentavos: 25000,
    },
  })
  expect(r.status()).toBe(204)
  // Se guarda después de responder.
  await expect(async () => {
    await page.reload()
    await expect(titulo).toBeVisible()
    expect(await total()).toBe(antes + 1)
  }).toPass()
  const mensaje = bloque(page, /Últimos mensajes/)
    .getByRole('listitem')
    .first()
  await expect(mensaje).toContainText(codigo)
  await expect(mensaje).toContainText('Un monitor para programar, $250')

  // Los que nadie consultó llegan marcados a Rotar; nada cambia hasta aplicar.
  const quietos = await bloque(page, /Sin consultas/)
    .getByRole('listitem')
    .count()
  const [nombre] = await bloque(page, /Sin consultas/)
    .getByRole('listitem')
    .locator('span span')
    .allInnerTexts()
  await page.getByRole('link', { name: 'Marcarlos para rotar' }).click()
  await expect(page.getByText(`Salen ${quietos}, entran 0`)).toBeVisible()
  await expect(page.getByRole('main').getByRole('button', { pressed: true })).toHaveCount(quietos)
  await boton(page, 'Aplicar rotación').click()
  await expect(page).toHaveURL('/panel')
  await expect(aviso(page)).toContainText('Rotación')
  expect(await enLaPagina(page, nombre!)).toBe('')
  await boton(page, 'Deshacer').click()
  await expect(aviso(page)).toContainText('Se deshizo')
  expect(await enLaPagina(page, nombre!)).not.toBe('')
})

test('en celular, Inicio y Métricas caben y se llega desde la barra', async ({ browser }) => {
  const page = await abrirPanel(browser, '/panel')
  await page.setViewportSize({ width: 390, height: 844 })
  const ancho = () => page.evaluate(() => document.documentElement.scrollWidth)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  expect(await ancho()).toBe(390)
  await esAccesible(page)
  await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: 'Métricas' }).click()
  await expect(bloque(page, /Últimos mensajes/)).toBeVisible()
  const bases = await bloque(page, /mensajes en cuatro/)
    .locator('li span span')
    .evaluateAll((barras) => barras.map((b) => Math.round(b.getBoundingClientRect().bottom)))
  expect(new Set(bases).size).toBe(1)
  expect(await ancho()).toBe(390)
  await page.setViewportSize({ width: 390, height: 5000 })
  await esAccesible(page)
})
