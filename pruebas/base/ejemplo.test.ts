import { existsSync } from 'node:fs'
import type { Client } from 'pg'
import sharp from 'sharp'
import { afterAll, beforeAll, expect, test, vi } from 'vitest'
import { baseNueva, conectar, prepararVariables } from './apoyo'

vi.mock('next/cache', () => ({ cacheTag: () => {}, cacheLife: () => {} }))

let sql: Client
let ejemplo: typeof import('../../scripts/ejemplo/cargar')
let datos: typeof import('../../scripts/ejemplo/datos')

beforeAll(async () => {
  const nombre = await baseNueva()
  prepararVariables(nombre)
  sql = await conectar('postgres', nombre)
  ejemplo = await import('../../scripts/ejemplo/cargar')
  datos = await import('../../scripts/ejemplo/datos')
})
afterAll(() => sql.end())

const todo = async () => {
  const tablas =
    'marcas reglas_precio fotos productos producto_costos destacados consultas consulta_productos eventos'
  const filas: Record<string, unknown[]> = {}
  for (const t of tablas.split(' ')) filas[t] = (await sql.query(`select * from ${t} order by 1, 2`)).rows
  return filas
}

test('carga el catálogo del diseño', async () => {
  expect(await ejemplo.cargar()).toBe(17)
  const { obtenerCatalogo } = await import('@/lecturas/publica')
  const c = await obtenerCatalogo()
  expect(c.productos).toHaveLength(14)
  expect(
    c.productos
      .filter((p) => p.puesto)
      .map((p) => [p.puesto, p.nombre])
      .sort(),
  ).toEqual([
    [1, 'Acer ED320QR'],
    [2, 'MSI Pro MP251'],
    [3, 'Nexxt Bolt AX1800'],
    [4, 'MSI Pro H610M-G'],
    [5, 'Asus Prime A520M-K'],
  ])
  expect(Object.fromEntries(c.productos.map((p) => [p.nombre, p.precioCentavos]))).toMatchObject({
    'MSI Pro MP251': 12495,
    'Asus Prime A520M-K': 8489,
    'PNY RTX 5060 Ti 16 GB': 45999,
    'Logitech G502 X Plus': 13995,
  })
  expect(c.productos.filter((p) => p.descuento).map((p) => p.descuento!.centavos)).toEqual([1500, 2000])
  const perifericos = c.productos.filter((p) => p.categoriaId === 'perifericos').map((p) => p.nombre)
  expect(perifericos).toEqual(['Logitech G502 X Plus', 'Logitech G305', 'Logitech G910'])
})

test('cada foto existe y mide lo que dice', async () => {
  for (const f of datos.FOTOS) {
    expect(existsSync(`public/ejemplo/${f.rutaChica}`), f.rutaChica).toBe(true)
    const { width, height } = await sharp(`public/ejemplo/${f.rutaGrande}`).metadata()
    expect([width, height], f.rutaGrande).toEqual([f.ancho, f.alto])
  }
})

test('las métricas dan lo del diseño', async () => {
  const { obtenerMetricas } = await import('@/lecturas/metricas')
  const m = await obtenerMetricas()
  expect(m.semanas.map((s) => s.mensajes)).toEqual([9, 11, 13, 15])
  expect(m.vias).toEqual([
    { via: 'caja', mensajes: 23 },
    { via: 'presupuesto', mensajes: 11 },
    { via: 'otro_modelo', mensajes: 9 },
    { via: 'contacto', mensajes: 5 },
  ])
  expect(m.masPedidos.map((p) => p.unidades)).toEqual([8, 6, 5, 4])
  expect(m.noEncuentran[0]).toEqual({ termino: 'rtx 4060', veces: 6 })
  expect(m.presupuesto.montoMasFrecuente).toBe(70000)
  expect(m.sinConsultas.length).toBeGreaterThan(0)
  expect(new Set(m.ultimos.map((u) => u.via)).size).toBeGreaterThan(1)
})

test('repetir no duplica ni pisa lo editado', async () => {
  await sql.query(`update productos set nombre = 'Editado' where nombre = 'Logitech G305'`)
  await sql.query(`update destacados set producto_id = null where puesto = 5`)
  const antes = await todo()
  expect(await ejemplo.cargar()).toBe(0)
  expect(await todo()).toEqual(antes)
})

test('renovar solo toca las consultas de ejemplo y el descuento que vence', async () => {
  await sql.query(`insert into consultas (id, codigo, via) values (uuidv7(), 'M-22222', 'contacto')`)
  await sql.query(`update consultas set creada_en = creada_en - interval '60 days' where codigo <> 'M-22222'`)
  await sql.query(
    `update productos set descuento_centavos = null, descuento_fin = null where nombre = 'MSI Pro MP251'`,
  )
  await ejemplo.renovar()
  const { rows } = await sql.query(
    `select count(*)::int as total, count(*) filter (where creada_en > now() - interval '30 days')::int as recientes from consultas`,
  )
  expect(rows).toEqual([{ total: 49, recientes: 49 }])
  const mp251 = await sql.query(
    `select descuento_fin > now() + interval '5 days' as vigente from productos where nombre = 'MSI Pro MP251'`,
  )
  expect(mp251.rows).toEqual([{ vigente: true }])
  expect((await sql.query(`select 1 from productos where nombre = 'Editado'`)).rowCount).toBe(1)
})

test('vaciar y volver a cargar deja todo como al principio', async () => {
  await ejemplo.vaciar()
  const vacio = await todo()
  expect(
    ['marcas', 'reglas_precio', 'productos', 'consultas', 'eventos'].map((t) => vacio[t]!.length),
  ).toEqual([0, 0, 0, 0, 0])
  expect(await ejemplo.cargar()).toBe(17)
  expect((await sql.query('select 1 from fotos where libre_desde is not null')).rowCount).toBe(0)
  expect((await sql.query(`select 1 from productos where nombre = 'Editado'`)).rowCount).toBe(0)
})
