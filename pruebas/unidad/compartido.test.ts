import { readdirSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { crearCodigo, PATRON_DE_CODIGO } from '@/compartido/funciones/codigo'
import { dinero, leerDinero, partesDeDinero } from '@/compartido/funciones/dinero'
import { faltaParaPublicar } from '@/compartido/funciones/falta-para-publicar'
import { fechaLocal, instanteDesdeElSalvador, textoDeFecha } from '@/compartido/funciones/fechas'
import { montoDeDescuento } from '@/compartido/funciones/monto-de-descuento'
import { precioVigente, proximoVencimiento } from '@/compartido/funciones/precio-vigente'
import { claveDeMarca, coincide } from '@/compartido/funciones/texto'

test('importes', () => {
  expect(dinero(27995)).toBe('$279.95')
  expect(dinero(5)).toBe('$0.05')
  expect(dinero(123456789)).toBe('$1,234,567.89')
  expect(dinero(-1050)).toBe('-$10.50')
  expect(partesDeDinero(27995)).toEqual({ entero: '$279', centavos: '95' })
})

test.each([
  ['279.95', 27995],
  [' $1,279.9 ', 127990],
  ['80', 8000],
  ['80.', 8000],
  ['0', 0],
  ['1.1', 110],
  ['21474836.47', 2147483647],
  ['21474836.48', null],
  ['279,95', null],
  ['1.005', null],
  ['-5', null],
  ['1e3', null],
  ['', null],
])('leerDinero(%j) → %j', (texto, centavos) => expect(leerDinero(texto)).toBe(centavos))

describe('fechas de El Salvador', () => {
  test('va y vuelve, también al cambiar de día', () => {
    const instante = instanteDesdeElSalvador('2027-01-31T18:30')!
    expect(instante.toISOString()).toBe('2027-02-01T00:30:00.000Z')
    expect(fechaLocal(instante)).toBe('2027-01-31T18:30')
    expect(textoDeFecha(instante)).toBe('31 ene, 6:30 p. m.')
  })
  test.each(['2027-02-31T10:00', '2027-01-31', '2027-01-31T24:00', '2027-13-01T10:00', 'mañana'])(
    'rechaza %s',
    (texto) => expect(instanteDesdeElSalvador(texto)).toBeNull(),
  )
})

describe('descuentos', () => {
  const fin = '2027-01-31T18:00:00.000Z'
  const hora = Date.parse(fin)
  test.each([
    ['sin descuento', null, 10000, null],
    ['sin fecha de fin', { centavos: 1500, fin: null }, 8500, 1500],
    ['mayor que el precio', { centavos: 10001, fin: null }, 10000, null],
    ['igual al precio', { centavos: 10000, fin: null }, 10000, null],
  ])('%s', (_, descuento, finalCentavos, descuentoCentavos) =>
    expect(precioVigente(10000, descuento, hora)).toEqual({ finalCentavos, descuentoCentavos }),
  )
  test('vence en el instante exacto', () => {
    expect(precioVigente(10000, { centavos: 1, fin }, hora - 1).finalCentavos).toBe(9999)
    expect(precioVigente(10000, { centavos: 1, fin }, hora).finalCentavos).toBe(10000)
  })
  test('próximo vencimiento', () => {
    const con = (f: string | null) => ({ descuento: { centavos: 1, fin: f } })
    const lista = [con('2027-02-05T00:00:00Z'), con(fin), con(null), { descuento: null }]
    expect(proximoVencimiento(lista, hora - 1)).toBe(hora)
    expect(proximoVencimiento(lista, hora)).toBe(Date.parse('2027-02-05T00:00:00Z'))
    expect(proximoVencimiento([con(null)], hora)).toBeNull()
  })
})

test('marcas escritas distinto comparten clave', () => {
  for (const nombre of ['TP-Link', 'tp link', ' TP–LINK ']) expect(claveDeMarca(nombre)).toBe('tplink')
  expect(claveDeMarca('be quiet!')).toBe('bequiet')
  expect(claveDeMarca('Ñandú')).toBe('nandu')
  expect(claveDeMarca('¡!')).toBe('')
})

test.each([
  ['Router TP-Link Archer BE9700', 'tplink archer', true],
  ['Teclado mecánico', 'MECANICO tecla', true],
  ['Teclado mecánico', 'mouse', false],
  ['Teclado mecánico', '  ', true],
  ['Fuente de 1200 W', '¿?', false],
])('coincide(%j, %j) → %j', (texto, busqueda, si) => expect(coincide(texto, busqueda)).toBe(si))

test('los códigos cumplen el mismo patrón que la base', () => {
  const codigos = Array.from({ length: 2000 }, crearCodigo)
  for (const c of codigos) {
    expect(c).toMatch(PATRON_DE_CODIGO)
    expect(c).toMatch(/^M-[2-9A-HJKMNP-TV-Z]{5}$/)
  }
  expect(new Set(codigos).size).toBeGreaterThan(1990)
})

test('monto de un descuento, o nada si no aplica', () => {
  expect(montoDeDescuento(12495, { tipo: 'monto', valor: 1500 })).toBe(1500)
  expect(montoDeDescuento(12495, { tipo: 'porcentaje', valor: 1250 })).toBe(1562)
  expect(montoDeDescuento(4495, { tipo: 'monto', valor: 4495 })).toBeNull()
  expect(montoDeDescuento(3, { tipo: 'porcentaje', valor: 100 })).toBeNull()
  expect(montoDeDescuento(null, { tipo: 'monto', valor: 100 })).toBeNull()
})

test('lo que falta para publicar', () => {
  expect(faltaParaPublicar({ tieneFoto: false, precioCentavos: null })).toEqual(['foto', 'precio'])
  expect(faltaParaPublicar({ tieneFoto: true, precioCentavos: 100 })).toEqual([])
})

test('cada archivo de funciones compartidas tiene prueba', () => {
  const probados = [
    'codigo',
    'dinero',
    'falta-para-publicar',
    'fechas',
    'monto-de-descuento',
    'precio-vigente',
    'texto',
    'use-ahora',
    'whatsapp',
  ]
  expect(readdirSync('src/compartido/funciones').map((f) => f.replace(/\.tsx?$/, ''))).toEqual(probados)
})
