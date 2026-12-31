import { expect, test, type Page } from '@playwright/test'
import { abrirPanel, esAccesible } from './apoyo'

const AJUSTES = '/panel/ajustes'
const aviso = (page: Page) => page.getByRole('main').locator('..').getByRole('status').last()
const fila = (page: Page, marca: string) => page.getByRole('listitem').filter({ hasText: marca })
const boton = (page: Page, nombre: string) => page.getByRole('button', { name: nombre, exact: true })

async function agregar(page: Page, texto: string) {
  await page.getByLabel('Agregar marcas').fill(texto)
  await boton(page, 'Agregar').click()
}

test('marcas: agregar varias, editar, retirar, reactivar, borrar y deshacer', async ({ browser }) => {
  const page = await abrirPanel(browser, AJUSTES)
  await agregar(page, 'Zotac, zotac\nEVGA, msi')
  await expect(aviso(page)).toHaveText('Se agregaron 2 marcas')
  await expect(page.getByText('Ya estaba: MSI.')).toBeVisible()
  await expect(page.getByLabel('Agregar marcas')).toHaveValue('')
  await esAccesible(page)

  await agregar(page, `Buena, ${'x'.repeat(61)}`)
  await expect(page.getByText('Admite hasta 60 caracteres.')).toBeVisible()
  await expect(page.getByLabel('Agregar marcas')).toHaveValue(/Buena/)
  await page.getByLabel('Agregar marcas').fill('')

  await boton(page, 'Editar EVGA').press('Enter')
  const nombre = page.getByLabel('Nombre de EVGA')
  await expect(nombre).toBeFocused()
  await nombre.fill('Zotac')
  await nombre.press('Enter')
  await expect(page.getByText('Ya existe una marca con ese nombre.')).toBeVisible()
  await nombre.fill('Evga Corp')
  await nombre.press('Enter')
  await expect(boton(page, 'Editar Evga Corp')).toBeFocused()

  await boton(page, 'Retirar Evga Corp').click()
  await expect(fila(page, 'Evga Corp')).toContainText('Retirada')
  await page.reload()
  await expect(fila(page, 'Evga Corp')).toContainText('Retirada')
  await boton(page, 'Reactivar Evga Corp').click()
  await expect(fila(page, 'Evga Corp')).not.toContainText('Retirada')

  // Una marca con productos no se puede borrar.
  await expect(fila(page, 'MSI')).toContainText('productos')
  await expect(boton(page, 'Borrar MSI')).toHaveCount(0)

  await boton(page, 'Borrar Evga Corp').click()
  await expect(fila(page, 'Evga Corp')).toHaveCount(0)
  // El aviso sigue al cambiar de pantalla.
  await page.getByRole('link', { name: 'Inicio', exact: true }).click()
  await expect(page).toHaveURL('/panel')
  await boton(page, 'Deshacer').click()
  await expect(aviso(page)).toHaveText('Se deshizo: Se borró la marca Evga Corp')
  await expect(boton(page, 'Deshacer')).toHaveCount(0)
  await page.goto(AJUSTES)
  await expect(fila(page, 'Evga Corp')).toBeVisible()
})

test('dos personas cambian la misma marca: nadie pierde lo escrito', async ({ browser }) => {
  const una = await abrirPanel(browser, AJUSTES)
  await agregar(una, 'Biostar')
  await expect(fila(una, 'Biostar')).toBeVisible()
  const otra = await abrirPanel(browser, AJUSTES)
  await boton(otra, 'Editar Biostar').click()
  await otra.getByLabel('Nombre de Biostar').fill('Biostar Corp')

  await boton(una, 'Retirar Biostar').click()
  await expect(fila(una, 'Biostar')).toContainText('Retirada')

  await boton(otra, 'Guardar').click()
  const ventana = otra.getByRole('dialog', { name: 'Otra persona guardó primero' })
  await expect(ventana).toContainText('La marca se retiró.')
  await esAccesible(otra)
  await boton(otra, 'Seguir con lo escrito').click()
  await expect(ventana).toBeHidden()
  await expect(otra.getByLabel('Nombre de Biostar')).toHaveValue('Biostar Corp')
  await boton(otra, 'Guardar').click()
  // Queda lo de las dos.
  await expect(fila(otra, 'Biostar Corp')).toContainText('Retirada')

  // Descartar trae lo que hay guardado.
  await boton(una, 'Editar Biostar').click()
  await una.getByLabel('Nombre de Biostar').fill('Otro nombre')
  await boton(una, 'Guardar').click()
  await boton(una, 'Descartar lo escrito').click()
  await expect(una.getByLabel('Nombre de Biostar Corp')).toHaveValue('Biostar Corp')
})

test('salir sin guardar pregunta: menú, Atrás, cerrar sesión y cerrar la pestaña', async ({ browser }) => {
  const page = await abrirPanel(browser, '/panel')
  await page.getByRole('link', { name: 'Ajustes' }).click()
  const campo = page.getByLabel('Agregar marcas')
  await campo.fill('Sin guardar')
  const ventana = page.getByRole('dialog', { name: 'Hay cambios sin guardar' })

  await page.getByRole('link', { name: 'Inicio', exact: true }).click()
  await expect(ventana).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(ventana).toBeHidden()

  await boton(page, 'Cerrar sesión').click()
  await boton(page, 'Seguir editando').click()
  await expect(campo).toHaveValue('Sin guardar')

  const pregunta = page.waitForEvent('dialog')
  const cierre = page.close({ runBeforeUnload: true })
  const nativa = await pregunta
  expect(nativa.type()).toBe('beforeunload')
  await nativa.dismiss()
  await cierre

  await page.evaluate(() => history.back())
  await expect(ventana).toBeVisible()
  await expect(page).toHaveURL(AJUSTES)
  await boton(page, 'Salir sin guardar').click()
  await expect(page).toHaveURL('/panel')

  // Lo descartado no vuelve a aparecer, y ya no pregunta.
  await page.getByRole('link', { name: 'Ajustes' }).click()
  await expect(campo).toHaveValue('')
  await page.getByRole('link', { name: 'Inicio', exact: true }).click()
  await expect(page).toHaveURL('/panel')
})

test('sin conexión o con la sesión vencida, lo escrito sigue ahí', async ({ browser }) => {
  const page = await abrirPanel(browser, AJUSTES)
  const contexto = page.context()
  await contexto.setOffline(true)
  await agregar(page, 'Sapphire')
  await expect(page.getByText('Conviene revisar la conexión')).toBeVisible()
  await expect(page.getByLabel('Agregar marcas')).toHaveValue('Sapphire')
  await contexto.setOffline(false)

  const { cookies } = await contexto.storageState()
  await contexto.clearCookies()
  await boton(page, 'Agregar').click()
  await expect(page.getByRole('dialog', { name: 'La sesión venció' })).toBeVisible()
  const pestana = contexto.waitForEvent('page')
  await page.getByRole('link', { name: 'Abrir en otra pestaña' }).click()
  await expect(await pestana).toHaveURL(/\/panel\/entrar/)
  await contexto.addCookies(cookies)

  await expect(page.getByLabel('Agregar marcas')).toHaveValue('Sapphire')
  await boton(page, 'Agregar').click()
  await expect(aviso(page)).toHaveText('Se agregó 1 marca')
})

test('el inventario se activa, se conserva y se deshace; apagado, solo lo menciona Ajustes', async ({
  browser,
}) => {
  const page = await abrirPanel(browser, AJUSTES)
  const interruptor = page.getByRole('switch', { name: 'Llevar inventario' })
  await expect(interruptor).not.toBeChecked()
  await interruptor.press('Space')
  await expect(interruptor).toBeChecked()
  await page.reload()
  await expect(interruptor).toBeChecked()
  await interruptor.press('Space')
  await expect(aviso(page)).toHaveText('Se desactivó el inventario')
  await expect(interruptor).not.toBeChecked()
  await boton(page, 'Deshacer').click()
  await expect(interruptor).toBeChecked()
  await interruptor.press('Space')
  await expect(interruptor).not.toBeChecked()

  await page.goto('/panel')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(page.locator('body')).not.toContainText(/inventario|unidades/i)

  // En celular, el aviso ocupa su renglón encima de la barra.
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(AJUSTES)
  await interruptor.click()
  await expect(boton(page, 'Deshacer')).toBeVisible()
  const abajo = await aviso(page).evaluate((e) => e.parentElement!.getBoundingClientRect().bottom)
  const barra = (await page.getByRole('navigation', { name: 'Principal' }).boundingBox())!
  expect(Math.abs(abajo - barra.y)).toBeLessThanOrEqual(1)
  await esAccesible(page)
  await boton(page, 'Deshacer').click()
  await expect(interruptor).not.toBeChecked()
})
