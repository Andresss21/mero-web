import { expect, test } from 'vitest'
import { fallaDeMarcas, leerMarcas } from '@/componentes/panel/ajustes/leer-marcas'
import { combinar } from '@/componentes/panel/estado/combinar'
import { estaEn } from '@/componentes/panel/marco/secciones'

test('en un conflicto, lo escrito se conserva y lo demás toma lo que guardó la otra persona', () => {
  const base = { version: 1, nombre: 'A', precio: 100, descuento: { centavos: 5, fin: null } }
  const nuevo = { version: 2, nombre: 'C', precio: 120, descuento: { centavos: 9, fin: null } }
  expect(combinar(base, nuevo, { ...base, nombre: 'B' })).toEqual({ ...nuevo, nombre: 'B' })
  expect(combinar(base, nuevo, { ...base, descuento: { centavos: 7, fin: null } })).toEqual({
    ...nuevo,
    descuento: { centavos: 7, fin: null },
  })
})

test('las marcas se separan por comas o renglones y el error dice cuál es', () => {
  const nombres = leerMarcas(' MSI, TP-Link\n\n Zotac ,')
  expect(nombres).toEqual(['MSI', 'TP-Link', 'Zotac'])
  expect(fallaDeMarcas(nombres, { 'nombres.1': 'Muy largo.' })).toBe('«TP-Link»: Muy largo.')
  expect(fallaDeMarcas(nombres, { nombres: 'Demasiadas.' })).toBe('Demasiadas.')
  expect(fallaDeMarcas(nombres)).toBeUndefined()
})

test('el menú marca una sección también en sus pantallas internas, salvo Inicio', () => {
  expect(estaEn('/panel', '/panel')).toBe(true)
  expect(estaEn('/panel', '/panel/ajustes')).toBe(false)
  expect(estaEn('/panel/ajustes', '/panel/ajustes/algo')).toBe(true)
  expect(estaEn('/panel/ajustes', '/panel/ajustes-2')).toBe(false)
})
