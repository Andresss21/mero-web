import { expect, test, type Page } from '@playwright/test'
import { Client } from 'pg'
import { abrirPanel, boton } from './apoyo'
import { fallasDeDiseno } from './fallas-de-diseno'

// `FOTOS=carpeta` guarda además una captura de cada pantalla en cada ancho, para mirarlas.
const ANCHOS = [320, 390, 768, 1024, 1440, 1920]
const LARGO =
  'Tarjeta gráfica Gigabyte GeForce RTX 5090 Aorus Master Ice 32 GB edición especial blanca con soporte y tres ventiladores'
const sql = new Client({ connectionString: process.env.PRUEBA_BASE })

/** Lo que más cuesta acomodar. Se agrega aparte y se quita al final: las demás pruebas no lo ven. */
test.beforeAll(async () => {
  await sql.connect()
  const difíciles: [
    nombre: string,
    categoria: string,
    precio: number | null,
    descuento: number | null,
    descripcion: string,
  ][] = [
    [LARGO, 'monitores', 499995, 15000, 'Una descripción larga. '.repeat(21).trim()],
    ['Corto', 'monitores', 127995, 100000, ''],
    ...Array.from(
      { length: 9 },
      (_, i) =>
        [`Difícil ${i + 1} de muchos`, 'redes', 99995 + i, 10000, 'Una frase.'] as [
          string,
          string,
          number,
          number,
          string,
        ],
    ),
    ['Difícil sin foto', 'gabinetes', null, null, ''],
  ]
  for (const [i, [nombre, categoria, precio, descuento, descripcion]] of difíciles.entries()) {
    const id = `00000000-0000-4000-8000-0000000d${String(i).padStart(4, '0')}`
    if (precio)
      await sql.query(
        `insert into fotos (id, almacen, ruta_grande, ruta_chica, ancho, alto)
         select $1, almacen, ruta_grande || $3, ruta_chica || $3, ancho, alto from fotos order by id limit 1 offset $2`,
        [id, i % 14, `?${i}`],
      )
    await sql.query(
      `insert into productos (id, nombre, descripcion, categoria_id, foto_id, precio_centavos, descuento_centavos, ancho_caja, en_catalogo, posicion)
       values ($1, $2, $3, $4, $5, $6, $7, 30, $8, 0)`,
      [id, nombre, descripcion, categoria, precio && id, precio, descuento, precio !== null],
    )
  }
  await sql.query(
    `update destacados set producto_id = '00000000-0000-4000-8000-0000000d0000' where puesto = 5`,
  )
})
test.afterAll(async () => {
  await sql.query(`
    update destacados set producto_id = (select id from productos where nombre = 'Asus Prime A520M-K') where puesto = 5;
    delete from productos where id::text like '%-0000000d%';
    delete from fotos where id::text like '%-0000000d%'`)
  await sql.end()
})

const paso = (page: Page, nombre: string) =>
  page.getByRole('navigation', { name: 'Pasos' }).getByRole('button', { name: nombre }).click()
const escoger = (page: Page, nombre: string | RegExp) =>
  page.getByRole('main').getByRole('button', { name: nombre }).first().click()

const FICHA = '/panel/producto/00000000-0000-4000-8000-0000000d0000'
const PANTALLAS: [nombre: string, ruta: string, preparar?: (page: Page) => Promise<unknown>][] = [
  ['inicio', '/panel'],
  ['pagina', '/panel/pagina'],
  ['pagina-puesto', '/panel/pagina', (p) => p.getByRole('button', { name: 'Cambiar' }).first().click()],
  ['pagina-busqueda', '/panel/pagina', (p) => p.getByRole('searchbox').first().fill('d')],
  [
    'rotar',
    '/panel/rotar',
    async (p) => {
      await escoger(p, /^Tarjeta gráfica Giga/)
      await escoger(p, /^PNY/)
    },
  ],
  [
    'rotar-vista',
    '/panel/rotar',
    async (p) => {
      await escoger(p, /^Acer/)
      await escoger(p, /^PNY/)
      await boton(p, 'Ver cómo queda').click()
    },
  ],
  [
    'descuentos',
    '/panel/descuentos',
    async (p) => {
      await p.getByLabel('Descuento ($)').fill('1500')
      await escoger(p, /^Tarjeta gráfica Giga/)
      await escoger(p, /^AMD/)
    },
  ],
  [
    'descuentos-error',
    '/panel/descuentos',
    async (p) => {
      await p.getByLabel('Descuento ($)').fill('5')
      await p.getByLabel('Termina el (opcional)').fill('2020-01-01T10:00')
      await escoger(p, /^AMD/)
      await boton(p, 'Aplicar descuento').click()
      await expect(p.getByText('La fecha ya pasó.')).toBeVisible()
    },
  ],
  ['reglas', '/panel/reglas'],
  [
    'regla',
    '/panel/reglas/nueva',
    async (p) => {
      await p.getByLabel('Nombre').fill('Una regla con un nombre bastante largo para lo que se acostumbra')
      await p.getByRole('radio', { name: 'Distinto en cada producto' }).check()
      await p.getByLabel('Valor inicial (%)').fill('125.5')
      await escoger(p, /^PNY/)
      await escoger(p, /^Corsair/)
    },
  ],
  ['metricas', '/panel/metricas'],
  [
    'ajustes',
    '/panel/ajustes',
    (p) =>
      p
        .getByRole('button', { name: /^Editar/ })
        .first()
        .click(),
  ],
  ['nuevo', '/panel/producto/nuevo'],
  ['ficha-datos', FICHA],
  [
    'ficha-precio',
    FICHA,
    async (p) => {
      await paso(p, 'Precio')
      await p
        .getByRole('button', { name: 'Destacado' })
        .or(p.getByText('Destacado', { exact: true }))
        .first()
        .click()
    },
  ],
  [
    'ficha-lugar',
    FICHA,
    async (p) => {
      await paso(p, 'Lugar')
      await p.getByText('Caja', { exact: true }).first().click()
    },
  ],
  ['ficha-foto', FICHA, (p) => paso(p, 'Foto')],
  [
    'salir',
    FICHA,
    async (p) => {
      await p.getByLabel('Nombre').fill('Otro nombre')
      await p.getByRole('link', { name: 'Volver' }).click()
      await expect(p.getByRole('dialog')).toBeVisible()
    },
  ],
]

for (const [nombre, ruta, preparar] of PANTALLAS)
  test(`se ve bien: ${nombre}`, async ({ browser }) => {
    const page = await abrirPanel(browser, ruta)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await preparar?.(page)
    const fallas: string[] = []
    for (const width of ANCHOS) {
      // Tan alta como lo que muestra: nada fijo queda encima y se ve todo de una vez.
      await page.setViewportSize({ width, height: 900 })
      const alto = await page.evaluate(
        () => (document.querySelector('dialog[open]') ?? document.documentElement).scrollHeight,
      )
      await page.setViewportSize({ width, height: Math.max(900, alto) })
      await page.evaluate(() => document.fonts.ready)
      fallas.push(...(await fallasDeDiseno(page)).map((f) => `${width} px, ${f}`))
      if (process.env.FOTOS) await page.screenshot({ path: `${process.env.FOTOS}/${nombre}-${width}.png` })
    }
    expect(fallas).toEqual([])
  })
