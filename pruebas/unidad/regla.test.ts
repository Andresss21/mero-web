import { expect, test } from 'vitest'
import {
  armarEnvio,
  borradorDe,
  conProducto,
  describirCambios,
  hayNumerosMalEscritos,
  precioNuevo,
  sinProducto,
} from '@/componentes/panel/reglas/borrador'
import { describirRegla } from '@/componentes/panel/negocio/regla'
import type { DatosPanel, ProductoDelPanel, Regla } from '@/compartido/tipos/panel'

const regla: Regla = {
  id: 'r',
  version: 3,
  nombre: 'Estándar',
  tipo: 'porcentaje',
  valor: 5000,
  valorPorProducto: false,
  incluyeEnvio: true,
  terminacion: '95',
}
const producto = (id: string, reglaId: string | null, valorPropio: number | null = null) =>
  ({
    id,
    version: 1,
    precioCentavos: 1000,
    interno: { costoCentavos: 10000, envioCentavos: 1000, reglaId, valorPropio },
  }) as ProductoDelPanel
const [a, b, c] = [producto('a', 'r'), producto('b', 'r'), producto('c', 'otra')]
const datos = { productos: [b, a, c], reglas: [regla] } as unknown as DatosPanel
const inicial = borradorDe(regla, datos)

test('quitar un producto y volver a agregarlo deja la regla como estaba', () => {
  const sin = sinProducto(inicial.productos, 'a')
  expect(sin).toEqual({ b: '' })
  expect(JSON.stringify(conProducto(sin, 'a'))).toBe(JSON.stringify(inicial.productos))
})

test('el precio nuevo es el que calcula la regla; quien sale conserva el suyo', () => {
  expect(precioNuevo(inicial, a)).toBe(16595)
  expect(precioNuevo(inicial, c)).toBe(1000)
  expect(precioNuevo({ ...inicial, valor: 'abc' }, a)).toBe(1000)
  const propio = { ...inicial, valorPorProducto: true, productos: { a: '10', b: '' } }
  expect(precioNuevo(propio, a)).toBe(12195)
  // Sin valor propio, usa el de la regla.
  expect(precioNuevo(propio, b)).toBe(16595)
})

test('se envían los que quedan y los que salen, y el valor propio solo si la regla lo usa', () => {
  const productos = conProducto(sinProducto(inicial.productos, 'a'), 'c', '12,5')
  expect(armarEnvio('r', { ...inicial, productos }, datos)).toEqual({
    ...regla,
    productos: [
      { id: 'b', version: 1, valorPropio: null },
      { id: 'c', version: 1, valorPropio: null },
    ],
    salen: [{ id: 'a', version: 1 }],
  })
  const { productos: quedan } = armarEnvio('r', { ...inicial, valorPorProducto: true, productos }, datos)
  expect(quedan).toContainEqual({ id: 'c', version: 1, valorPropio: 1250 })
})

test('un valor propio mal escrito solo importa si la regla lo usa', () => {
  const mal = { ...inicial, productos: { a: 'x' } }
  expect(hayNumerosMalEscritos(mal)).toBe(false)
  expect(hayNumerosMalEscritos({ ...mal, valorPorProducto: true })).toBe(true)
})

test('la regla y sus cambios se dicen en una frase', () => {
  expect(describirRegla(regla)).toBe('50% sobre el costo y el envío, terminado en .95')
  expect(
    describirRegla({
      ...regla,
      tipo: 'monto',
      valorPorProducto: true,
      incluyeEnvio: false,
      terminacion: 'exacta',
    }),
  ).toBe('Monto propio de cada producto sobre el costo')
  expect(describirCambios(inicial, { ...inicial, nombre: 'Otra', productos: { a: '' } })).toEqual([
    'El nombre: antes Estándar, ahora Otra.',
    'Los productos: antes 2 productos, ahora 1 producto.',
  ])
  expect(describirCambios(inicial, { ...inicial, productos: { a: '', c: '' } })).toHaveLength(1)
})
