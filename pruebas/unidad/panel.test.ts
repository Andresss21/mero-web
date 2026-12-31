import { expect, test } from 'vitest'
import { fallaDeMarcas, leerMarcas } from '@/componentes/panel/ajustes/leer-marcas'
import { combinar } from '@/componentes/panel/estado/combinar'
import { filtrar } from '@/componentes/panel/estado/filtrar'
import { leerImporte } from '@/componentes/panel/estado/leer-importe'
import { mover } from '@/componentes/panel/estado/mover'
import { estaEn } from '@/componentes/panel/marco/secciones'
import { rotacion, SIN_MARCAR } from '@/componentes/panel/rotar/rotacion'
import type { DatosPanel } from '@/compartido/tipos/panel'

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

test('mover lleva uno a su lugar nuevo y corre los demás', () => {
  const lista = ['a', 'b', 'c', 'd']
  expect(mover(lista, 0, 2)).toEqual(['b', 'c', 'a', 'd'])
  expect(mover(lista, 3, 0)).toEqual(['d', 'a', 'b', 'c'])
  for (const fuera of [-1, 4]) expect(mover(lista, 1, fuera)).toBe(lista)
})

test('el menú marca una sección también en sus pantallas internas, salvo Inicio', () => {
  expect(estaEn('/panel', '/panel')).toBe(true)
  expect(estaEn('/panel', '/panel/ajustes')).toBe(false)
  expect(estaEn('/panel/ajustes', '/panel/ajustes/algo')).toBe(true)
  expect(estaEn('/panel/ajustes', '/panel/ajustes-2')).toBe(false)
})

test.each([
  ['89.5', 8950],
  ['89,5', 8950],
  ['$89,95', 8995],
  ['1,279', 127900],
  ['1,279.50', 127950],
  ['12,5', 1250],
  ['1.234,5', null],
  ['abc', null],
])('leerImporte(%j) → %j', (texto, centavos) => expect(leerImporte(texto)).toBe(centavos))

test('la rotación dice qué cambia y olvida lo que otra persona ya movió', () => {
  const producto = (id: string, categoriaId: string, enCatalogo: boolean) => ({ id, categoriaId, enCatalogo })
  const datos = {
    productos: [producto('a', 'x', true), producto('b', 'x', true), producto('c', 'y', false)],
    categorias: [
      { id: 'x', nombre: 'X' },
      { id: 'y', nombre: 'Y' },
      { id: 'z', nombre: 'Z' },
    ],
    portada: [null, 'b', 'a', null, null],
  } as unknown as DatosPanel
  const r = rotacion({ salen: ['a', 'b', 'c'], entran: ['c', 'a'] }, datos)
  // «c» ya está fuera y «a» ya está dentro: esas marcas viejas no cuentan.
  expect(r.salen.map((p) => p.id)).toEqual(['a', 'b'])
  expect(r.entran.map((p) => p.id)).toEqual(['c'])
  expect(r.puestosLibres).toEqual([2, 3])
  expect(r.categorias.map((c) => [c.nombre, c.productos.map((p) => p.id)])).toEqual([
    ['X', []],
    ['Y', ['c']],
  ])
  expect(rotacion(SIN_MARCAR, datos).categorias).toEqual([])
})

test('el filtro busca sin tildes, por marca o categoría, y ordena como la página', () => {
  const producto = (nombre: string, categoriaId: string, marcaId: string | null = null) => ({
    nombre,
    categoriaId,
    marcaId,
    descripcion: '',
  })
  const productos = [
    producto('Gris', 'b'),
    producto('Rojo', 'a', 'm'),
    producto('Azul', 'a'),
  ] as unknown as DatosPanel['productos']
  const datos = {
    marcas: [{ id: 'm', nombre: 'Lógica' }],
    categorias: [
      { id: 'a', nombre: 'Ratones' },
      { id: 'b', nombre: 'Gráficas' },
    ],
  } as unknown as DatosPanel
  const nombres = (texto: string, categoriaId = '') =>
    filtrar(productos, { texto, categoriaId }, datos).map((p) => p.nombre)
  expect(nombres('')).toEqual(['Rojo', 'Azul', 'Gris'])
  expect(nombres('logica')).toEqual(['Rojo'])
  expect(nombres('graficas')).toEqual(['Gris'])
  expect(nombres('', 'a')).toEqual(['Rojo', 'Azul'])
})
