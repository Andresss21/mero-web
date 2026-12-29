import type { Client } from 'pg'
import { afterAll, beforeAll, beforeEach, expect, test, vi } from 'vitest'
import { PERMISOS } from '@/compartido/tipos/permisos'
import type { Actor } from '@/modulos/acceso'
import { baseNueva, conectar, prepararVariables } from './apoyo'

const falso = vi.hoisted(() => ({ actor: null as Actor | null, vencidas: [] as string[], falla: false }))
vi.mock('next/cache', () => ({
  updateTag: (etiqueta: string) => {
    if (falso.falla) throw new Error('caché caída')
    falso.vencidas.push(etiqueta)
  },
}))
vi.mock('@/modulos/acceso', async (original) => ({
  ...(await original<typeof import('@/modulos/acceso')>()),
  sesionActual: async () => falso.actor && { actor: falso.actor, segundoFactor: true },
}))

const persona: Actor = { tipo: 'persona', usuarioId: null, nombre: 'Prueba', permisos: PERMISOS }
const [zotac, tplink] = ['00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002']
const pedido = { id: zotac!, version: 1, nombre: 'Zotac Gaming', activa: true }

let sql: Client
let editarMarca: typeof import('@/entradas/panel/marcas').editarMarca
let escribir: typeof import('@/operaciones/escribir').escribir
let cambiarMarca: typeof import('@/modulos/catalogo').cambiarMarca

beforeAll(async () => {
  const nombre = await baseNueva()
  prepararVariables(nombre)
  // `cambios` no se puede vaciar como la aplicación.
  sql = await conectar('postgres', nombre)
  ;({ editarMarca } = await import('@/entradas/panel/marcas'))
  ;({ escribir } = await import('@/operaciones/escribir'))
  ;({ cambiarMarca } = await import('@/modulos/catalogo'))
})
afterAll(() => sql.end())

beforeEach(async () => {
  await sql.query('truncate cambios, marcas cascade')
  await sql.query(
    `insert into marcas (id, nombre, clave) values ('${zotac}', 'Zotac', 'zotac'), ('${tplink}', 'TP-Link', 'tplink')`,
  )
  Object.assign(falso, { actor: persona, vencidas: [], falla: false })
})

const marca = async () => (await sql.query(`select * from marcas where id = '${zotac}'`)).rows[0]
const cambios = async () => (await sql.query('select * from cambios')).rows
const sinCambios = async () => {
  expect(await marca()).toMatchObject({ nombre: 'Zotac', version: 1 })
  expect(await cambios()).toEqual([])
  expect(falso.vencidas).toEqual([])
}

test('guarda, anota un solo cambio y vence la caché', async () => {
  const r = await editarMarca({ ...pedido, nombre: '  Zotac Gaming ' })
  const despues = { id: zotac, nombre: 'Zotac Gaming', activa: true, version: 2 }
  const [anotado, ...otros] = await cambios()
  expect(r).toEqual({
    ok: true,
    datos: despues,
    cambio: { id: anotado.id, resumen: 'Se guardó la marca Zotac Gaming' },
  })
  expect(await marca()).toMatchObject({ clave: 'zotacgaming', version: 2 })
  expect(otros).toEqual([])
  expect(anotado).toMatchObject({
    operacion: 'editarMarca',
    antes: { id: zotac, nombre: 'Zotac', activa: true, version: 1 },
    despues,
    actor_nombre: 'Prueba',
  })
  expect(falso.vencidas).toEqual(['catalogo'])
})

test('rechaza una versión vieja', async () => {
  await editarMarca(pedido)
  expect(await editarMarca({ ...pedido, nombre: 'Otra' })).toMatchObject({ codigo: 'CONFLICTO' })
  expect(await marca()).toMatchObject({ nombre: 'Zotac Gaming', version: 2 })
})

test('rechaza una marca que ya existe escrita distinto', async () => {
  expect(await editarMarca({ ...pedido, nombre: 'tp link' })).toMatchObject({
    codigo: 'YA_EXISTE',
    campos: { nombre: expect.any(String) },
  })
  await sinCambios()
})

test('rechaza una marca que no existe', async () => {
  const id = '00000000-0000-4000-8000-000000000009'
  expect(await editarMarca({ ...pedido, id })).toMatchObject({ codigo: 'NO_EXISTE' })
})

test('señala el campo que no cumple', async () => {
  expect(await editarMarca({ ...pedido, nombre: ' ' })).toMatchObject({
    codigo: 'VALIDACION',
    campos: { nombre: 'Falta el nombre.' },
  })
  expect(await editarMarca({ ...pedido, nombre: '¡!' })).toMatchObject({
    campos: { nombre: 'Debe llevar letras o números.' },
  })
  // Una acción es una ruta pública: puede llegar cualquier cosa.
  for (const basura of [undefined, null, 'x', { ...pedido, extra: 1 }, { ...pedido, version: '1' }])
    expect(await editarMarca(basura as typeof pedido)).toMatchObject({ codigo: 'VALIDACION' })
  await sinCambios()
})

test('sin sesión o sin permiso no llega ni a validar', async () => {
  falso.actor = null
  expect(await editarMarca({} as typeof pedido)).toMatchObject({ codigo: 'SIN_SESION' })
  falso.actor = { ...persona, permisos: ['panel:leer'] }
  expect(await editarMarca(pedido)).toMatchObject({ codigo: 'SIN_PERMISO' })
  await sinCambios()
})

test('una falla a la mitad no deja nada', async () => {
  const intento = escribir({ ambito: 'panel', actor: persona }, async (tx) => {
    await cambiarMarca(tx, pedido)
    throw new Error('a la mitad')
  })
  await expect(intento).rejects.toThrow('a la mitad')
  await sinCambios()
})

test('si no se puede anotar, tampoco se guarda', async () => {
  const intento = escribir({ ambito: 'panel', actor: persona }, async (tx) => ({
    datos: await cambiarMarca(tx, pedido),
    eventos: ['marcas.cambio'],
    cambio: { operacion: 'x', resumen: 'x', antes: null, despues: undefined },
  }))
  await expect(intento).rejects.toThrow()
  await sinCambios()
})

test('si falla la caché, el cambio guardado se informa como guardado', async () => {
  const consola = vi.spyOn(console, 'error').mockImplementation(() => {})
  falso.falla = true
  expect(await editarMarca(pedido)).toMatchObject({ ok: true })
  expect(consola).toHaveBeenCalledOnce()
  consola.mockRestore()
})

test('de ocho a la vez con la misma versión, gana una', async () => {
  const r = await Promise.all(
    Array.from({ length: 8 }, (_, i) => editarMarca({ ...pedido, nombre: `Zotac ${i}` })),
  )
  expect(r.filter((x) => x.ok)).toHaveLength(1)
  expect(r.filter((x) => !x.ok && x.codigo === 'CONFLICTO')).toHaveLength(7)
  expect(await cambios()).toHaveLength(1)
})

test('responde OCUPADO si otra escritura no suelta el candado', { timeout: 15_000 }, async () => {
  await sql.query('begin')
  await sql.query('select pg_advisory_xact_lock(1)')
  try {
    expect(await editarMarca(pedido)).toMatchObject({ codigo: 'OCUPADO' })
  } finally {
    await sql.query('rollback')
  }
  await sinCambios()
})
