import { describe, expect, test } from 'vitest'
import { calcularPrecio } from '@/calculo/calcular-precio'

const estandar = {
  tipo: 'porcentaje',
  valor: 3000,
  valorPorProducto: false,
  incluyeEnvio: true,
  terminacion: '95',
} as const
const graficas = { ...estandar, valor: 1500, terminacion: '99' } as const
const fijo = {
  tipo: 'monto',
  valor: 1500,
  valorPorProducto: true,
  incluyeEnvio: true,
  terminacion: 'exacta',
} as const

// Costos inventados. Los precios son los que muestra el diseño del dashboard.
test.each([
  ['Acer ED320QR', 20500, 1000, estandar, null, 27995],
  ['MSI Pro MP251', 8950, 600, estandar, null, 12495],
  ['Nexxt Bolt AX1800', 4600, 400, fijo, 1499, 6499],
  ['MSI Pro H610M-G', 7800, 500, fijo, 1699, 9999],
  ['AMD Ryzen 5 2600', 5800, 300, estandar, null, 7995],
  ['Intel Core i5-12400F', 9600, 350, estandar, null, 12995],
  ['PNY RTX 5060 Ti', 38750, 1200, graficas, null, 45999],
  ['MSI RTX 3070', 29400, 1000, graficas, null, 34999],
  ['Corsair Vengeance', 15000, 400, fijo, 3599, 18999],
  ['Samsung 980 PRO', 8900, 300, estandar, null, 11995],
  ['Logitech G910', 7050, 600, estandar, null, 9995],
  ['Logitech G502 X', 10350, 400, estandar, null, 13995],
  ['Logitech G305', 3100, 300, estandar, null, 4495],
  ['TP-Link Archer', 18400, 800, estandar, null, 24995],
  ['be quiet!', 15700, 1200, estandar, null, 21995],
  ['Kolink Observatory', 4500, 1500, fijo, 1499, 7499],
])('%s cuesta lo mismo que en el diseño', (_, costo, envio, regla, propio, precio) => {
  expect(calcularPrecio(costo, envio, regla, propio)).toBe(precio)
})

describe('bordes', () => {
  test('sin costo no hay precio', () => {
    expect(calcularPrecio(null, 500, estandar, null)).toBeNull()
  })
  test('sin envío anotado cuenta como cero', () => {
    expect(calcularPrecio(10000, null, fijo, 0)).toBe(10000)
  })
  test('la regla puede dejar fuera el envío', () => {
    expect(calcularPrecio(10000, 500, { ...fijo, incluyeEnvio: false }, 0)).toBe(10000)
  })
  test('sin valor propio usa el inicial de la regla', () => {
    expect(calcularPrecio(10000, 0, fijo, null)).toBe(11500)
  })
  test('ignora un valor propio si la regla no los usa', () => {
    expect(calcularPrecio(10000, 0, { ...estandar, terminacion: 'exacta' }, 9999)).toBe(13000)
  })
  test('un precio que ya termina en .95 no sube; un centavo más, sí', () => {
    const suma = { ...fijo, terminacion: '95' } as const
    expect(calcularPrecio(10000, 0, suma, 95)).toBe(10095)
    expect(calcularPrecio(10000, 0, suma, 96)).toBe(10195)
  })
  test('medio centavo redondea hacia arriba', () => {
    expect(calcularPrecio(50, 0, { ...estandar, valor: 100, terminacion: 'exacta' }, null)).toBe(51)
  })
})
