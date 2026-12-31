import { expect, test } from 'vitest'
import {
  armarEnvio,
  borradorDe,
  describirCambios,
  hayNumerosMalEscritos,
} from '@/componentes/panel/ficha/borrador'
import type { DatosPanel } from '@/compartido/tipos/panel'

const datos = {
  productos: [],
  marcas: [{ id: 'm1', nombre: 'TP-Link', activa: true, version: 1, productos: 1 }],
  categorias: [{ id: 'redes', nombre: 'Redes' }],
  reglas: [
    {
      id: 'r1',
      version: 1,
      nombre: 'Propia',
      tipo: 'porcentaje',
      valor: 3000,
      valorPorProducto: true,
      incluyeEnvio: true,
      terminacion: '95',
    },
  ],
  portada: ['otro', 'p1', null, null, null],
  inventarioActivo: false,
  permisos: [],
} as unknown as DatosPanel

const producto = {
  id: 'p1',
  version: 4,
  nombre: 'Archer',
  marcaId: 'm1',
  descripcion: 'Router',
  categoriaId: 'redes',
  foto: null,
  precioCentavos: 14395,
  // Ya venció: si viajara sin haber cambiado, el servidor lo rechazaría.
  descuento: { centavos: 500, fin: '2020-01-01T00:00:00.000Z' },
  color: 'azul',
  anchoCaja: 30,
  enCatalogo: true,
  posicion: 1,
  unidades: 3,
  interno: { costoCentavos: 10000, envioCentavos: 1000, reglaId: 'r1', valorPropio: null },
} as DatosPanel['productos'][number]

const base = borradorDe(producto, datos)

test('sin tocar precio, descuento, puesto ni unidades, no viajan', () => {
  const envio = armarEnvio('p1', { ...base, nombre: 'Archer 2' }, base, datos)
  expect(envio).toMatchObject({ id: 'p1', version: 4, nombre: 'Archer 2', marca: { id: 'm1' } })
  for (const campo of ['precio', 'descuento', 'puesto', 'unidades']) expect(envio).not.toHaveProperty(campo)
})

test('el precio viaja con la regla y lo que se vio en pantalla', () => {
  expect(armarEnvio('p1', { ...base, valorPropio: '12,5' }, base, datos).precio).toEqual({
    modo: 'regla',
    costoCentavos: 10000,
    envioCentavos: 1000,
    reglaId: 'r1',
    valorPropio: 1250,
    precioVistoCentavos: 12395,
  })
  expect(armarEnvio('p1', { ...base, reglaId: '', directo: '99' }, base, datos).precio).toEqual({
    modo: 'directo',
    costoCentavos: 10000,
    envioCentavos: 1000,
    precioCentavos: 9900,
  })
})

test('marca, puesto, descuento y unidades', () => {
  const marca = (texto: string) => armarEnvio('p1', { ...base, marca: texto }, base, datos).marca
  expect(marca('tp link')).toEqual({ id: 'm1' })
  expect(marca('Zotac')).toEqual({ nueva: 'Zotac' })
  expect(marca(' ')).toBeNull()
  expect(armarEnvio('p1', { ...base, puesto: 1 }, base, datos)).toMatchObject({
    puesto: 1,
    ocupanteVisto: 'otro',
  })
  expect(armarEnvio('p1', { ...base, descuento: '', fin: '' }, base, datos).descuento).toBeNull()
  const conUnidades = { ...base, unidades: '8' }
  expect(armarEnvio('p1', conUnidades, base, datos)).not.toHaveProperty('unidades')
  expect(armarEnvio('p1', conUnidades, base, { ...datos, inventarioActivo: true }).unidades).toBe(8)
})

test('solo cuentan los números mal escritos que se ven', () => {
  expect(hayNumerosMalEscritos({ ...base, directo: 'x', unidades: 'x' }, datos)).toBe(false)
  expect(hayNumerosMalEscritos({ ...base, costo: 'x' }, datos)).toBe(true)
})

test('un conflicto no menciona las unidades con el inventario apagado', () => {
  const nuevo = { ...base, nombre: 'Otro', unidades: '9', puesto: null }
  expect(describirCambios(datos)(base, nuevo)).toEqual([
    'El nombre: antes Archer, ahora Otro.',
    'El puesto en la portada: antes 2, ahora ninguno.',
  ])
})
