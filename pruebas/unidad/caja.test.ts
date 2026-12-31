import { expect, test } from 'vitest'
import { leerGuardada, VACIA, type Caja, type Linea } from '@/componentes/publico/caja/guardada'
import { resolverCaja } from '@/componentes/publico/caja/resolver-caja'
import {
  conCodigo,
  deBusqueda,
  deCaja,
  deCategoria,
  dePresupuesto,
} from '@/componentes/publico/mensajes/mensajes'
import type { ProductoPublico } from '@/compartido/tipos/catalogo'

const DIA = 24 * 60 * 60 * 1000
const FIN = '2027-01-01T00:00:00.000Z'
const antes = Date.parse(FIN) - 1
const producto = (id: string, precioCentavos: number, descuento = 0): ProductoPublico => ({
  id,
  nombre: id,
  descripcion: '',
  marcaId: null,
  categoriaId: 'x',
  precioCentavos,
  descuento: descuento ? { centavos: descuento, fin: FIN } : null,
  color: 'azul',
  anchoCaja: 20,
  fotos: [],
  puesto: null,
})
const linea = (id: string, cantidad: number, precioVistoCentavos: number): Linea => ({
  id,
  cantidad,
  nombre: id,
  precioVistoCentavos,
})
const catalogo = { productos: [producto('a', 10000, 2500), producto('b', 5000)] }

test('total con descuento, y sin lo retirado', () => {
  const caja = resolverCaja([linea('a', 2, 7500), linea('b', 1, 5000), linea('z', 3, 900)], catalogo, antes)
  expect(caja.renglones.map((r) => r.estado)).toEqual(['vigente', 'vigente', 'retirado'])
  expect(caja).toMatchObject({ unidades: 3, totalCentavos: 20000 })
})
test('si el descuento vence con la caja abierta, cambian el precio y el total', () => {
  const caja = resolverCaja([linea('a', 2, 7500)], catalogo, antes + 1)
  expect(caja.renglones[0]!.estado).toBe('cambio_precio')
  expect(caja.totalCentavos).toBe(20000)
})
test('lo que confirmó el servidor manda sobre el catálogo cargado', () => {
  const lineas = [linea('a', 1, 7500), linea('b', 1, 5000), linea('nuevo', 1, 300)]
  const caja = resolverCaja(lineas, catalogo, antes, { a: null, b: 4000, nuevo: 300 })
  expect(caja.renglones.map((r) => r.estado)).toEqual(['retirado', 'cambio_precio', 'vigente'])
  expect(caja.totalCentavos).toBe(4300)
})

const guardada: Caja = {
  lineas: [linea('a', 2, 7500)],
  cambiada: 1000,
  contada: true,
  envio: { id: 'x', codigo: 'M-7K2QF', abierto: false },
}
test('la caja guardada dura 30 días desde el último cambio', () => {
  const texto = JSON.stringify(guardada)
  expect(leerGuardada(texto, 1000 + 30 * DIA)).toEqual(guardada)
  expect(leerGuardada(texto, 1001 + 30 * DIA)).toEqual(VACIA)
})
test.each([null, '', '{', 'null', '7', '[]', '{"lineas":{}}', '{"lineas":[]}'])(
  'guardada como %j, empieza vacía',
  (texto) => expect(leerGuardada(texto, 0)).toEqual(VACIA),
)
test('de una caja rota se conserva lo que se entiende', () => {
  const lineas = [
    linea('a', 2, 7500),
    linea('a', 5, 7500),
    linea('b', 0, 1),
    linea('c', 10, 1),
    linea('d', 1.5, 1),
    { ...linea('e', 1, 1), nombre: null },
    null,
  ]
  const leida = leerGuardada(JSON.stringify({ ...guardada, lineas, envio: { codigo: 'x' } }), 1000)
  expect(leida).toEqual({ ...guardada, envio: null })
})

test('mensajes, palabra por palabra', () => {
  const pieza = { nombre: 'Acer ED320QR', cantidad: 1, precioCentavos: 27995 }
  expect(conCodigo(deCaja([pieza], 27995), 'M-7K2QF')).toBe(
    'Hola, Mero. Quiero esta pieza:\n- Acer ED320QR ($279.95)\nTotal: $279.95\n¿Para cuándo me la consiguen?\n\nCódigo: M-7K2QF',
  )
  const otra = { nombre: 'Logitech G305', cantidad: 9, precioCentavos: 14999 }
  expect(deCaja([pieza, otra], 162986)).toBe(
    'Hola, Mero. Quiero estas piezas:\n- Acer ED320QR ($279.95)\n- 9 x Logitech G305 ($1,349.91)\nTotal: $1,629.86\n¿Para cuándo me las consiguen?',
  )
  expect(deCategoria('un monitor')).toBe('Hola, Mero. Ando buscando un monitor. ¿Qué me recomiendan?')
  expect(deCaja([], 0)).toBe(
    'Hola, Mero. Ando buscando una pieza que no vi en la página.\n¿Me ayudan a encontrarla?',
  )
  expect(dePresupuesto('una laptop', 'estudiar', '$700')).toBe(
    'Hola, Mero. Quiero una laptop para estudiar. Mi presupuesto es de $700. ¿Qué me recomiendan?',
  )
  expect(deBusqueda('rtx 5090')).toBe('Hola, Mero. Ando buscando: rtx 5090. ¿Lo consiguen?')
  expect(deBusqueda('')).toBe('Hola, Mero. Ando buscando una pieza que no vi en el catálogo.')
})
