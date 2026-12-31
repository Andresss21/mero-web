import { expect, test } from '@playwright/test'
import { Client } from 'pg'
import { abrirPanel, aviso, boton } from './apoyo'

test('una visita que empezó antes de guardar no deja la página con los datos viejos', async ({
  browser,
  request,
}) => {
  const sql = new Client({ connectionString: process.env.PRUEBA_BASE })
  await sql.connect()
  const page = await abrirPanel(browser, '/panel/pagina')
  const portada = page.getByRole('region', { name: 'Portada', exact: true })
  const enElInicio = async () => {
    const html = await (await request.get('/')).text()
    return [...html.matchAll(/<h3[^>]*>([^<]+)<\/h3>/g)].map((m) => m[1]).slice(0, 5)
  }
  const enLaBase = async () =>
    (
      await sql.query(
        'select nombre from destacados d join productos p on p.id = d.producto_id order by d.puesto',
      )
    ).rows.map((f: { nombre: string }) => f.nombre)
  const mover = () =>
    portada
      .getByRole('button', { name: /^Mover después/ })
      .first()
      .click()

  try {
    const inicial = await enLaBase()
    const inicio = Date.now()
    await mover()
    await expect(aviso(page)).toContainText('Se guardaron los destacados')
    // El segundo vencimiento ocurre después de responder: quien guarda no lo espera.
    expect(Date.now() - inicio).toBeLessThan(4000)
    const movido = await enLaBase()
    expect(movido).not.toEqual(inicial)
    await boton(page, 'Cerrar aviso').click()

    // La visita ya leyó los productos y espera las categorías…
    await sql.query('begin; lock table categorias in access exclusive mode')
    const visita = enElInicio()
    await expect
      .poll(async () => (await sql.query('select 1 from pg_locks where not granted')).rowCount)
      .toBeGreaterThan(0)
    // …mientras se guarda otro cambio.
    await mover()
    await expect.poll(enLaBase).toEqual(inicial)
    await page.waitForTimeout(500)
    await sql.query('commit')
    // Lo que alcanzó a leer: si ya trae lo nuevo, la prueba no provocó la carrera.
    expect(await visita).toEqual(movido)

    await expect.poll(enElInicio, { timeout: 15_000 }).toEqual(inicial)
  } finally {
    await sql.end()
  }
})
