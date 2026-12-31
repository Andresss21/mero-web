import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'

/**
 * Medidas tomadas de los diseños: por pantalla y tarjeta, `[x, y, ancho, alto]` de cada parte desde la
 * esquina de su tarjeta, en píxeles. En 390, `antes` mide solo el precio tachado: Andrés quitó la palabra.
 */
type Medidas = Record<string, [number, number, number, number]>
const diseno: Record<string, Record<string, Medidas>> = JSON.parse(
  readFileSync(new URL('./diseno.json', import.meta.url), 'utf8'),
)

const medir = (pagina: Page, tarjeta: string) =>
  pagina.locator(`[data-medir="${tarjeta}"] article`).evaluate((raiz): Medidas => {
    const marco = raiz.getBoundingClientRect()
    const partes = {
      tarjeta: raiz,
      precio: raiz.querySelector('[data-pieza=precio]'),
      centavos: raiz.querySelector('sup'),
      antes: raiz.querySelector('s')?.parentElement,
      rebaja: raiz.querySelector('em'),
      foto: raiz.querySelector('[data-pieza=foto]'),
      nombre: raiz.querySelector('h3'),
      descripcion: raiz.querySelector('p'),
      boton: raiz.lastElementChild!.querySelector('[class*=boton]') ?? raiz.lastElementChild,
    }
    return Object.fromEntries(
      Object.entries(partes).flatMap(([nombre, e]) => {
        const r = e?.getBoundingClientRect()
        return r ? [[nombre, [r.x - marco.x, r.y - marco.y, r.width, r.height]]] : []
      }),
    )
  })

/** Diferencia en píxeles de la pantalla. */
const comparar = (medido: Medidas, esperado: Medidas, escala = 1) => {
  expect(Object.keys(medido)).toEqual(Object.keys(esperado))
  const lejos = Object.entries(esperado).flatMap(([parte, valores]) =>
    valores.flatMap((v, i) => {
      // El recuadro del precio se ajusta a las cifras: su ancho no se ve, y los centavos ya dicen dónde terminan.
      if (parte === 'precio' && i === 2) return []
      const diferencia = medido[parte]![i]! - v * escala
      return Math.abs(diferencia) > 1 ? [`${parte} ${['x', 'y', 'ancho', 'alto'][i]}: ${diferencia}`] : []
    }),
  )
  expect(lejos).toEqual([])
}

const pantallas = { '1440': { width: 1440, height: 810 }, '390': { width: 390, height: 844 } }

for (const [ancho, viewport] of Object.entries(pantallas)) {
  test.describe(`${ancho} px`, () => {
    test.use({ viewport })
    test.beforeEach(async ({ page }) => {
      await page.goto('/muestra')
      await page.evaluate(() => document.fonts.ready)
    })

    for (const tarjeta of ['destacado-sin', 'destacado-con', 'catalogo-sin', 'catalogo-con']) {
      test(tarjeta, async ({ page }) => {
        comparar(await medir(page, tarjeta), diseno[ancho]![tarjeta]!)
      })
      // La muestra dibuja las vistas previas a medio tamaño, o a tres cuartos la de catálogo.
      test(`${tarjeta}, vista previa`, async ({ page }) => {
        const escala = tarjeta.startsWith('destacado') ? 0.5 : 0.75
        comparar(await medir(page, `vista-${tarjeta}`), diseno['1440']![tarjeta]!, escala)
      })
    }
  })
}
