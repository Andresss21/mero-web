import { readdirSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { pendientes } from '../../scripts/base/migraciones'
import * as valores from '@/compartido/tipos/valores'
import { baseNueva, conectar, urlDe } from './apoyo'

test('la aplicación ve que la base está al día', async () => {
  expect(await pendientes(urlDe('mero_app', await baseNueva()))).toBe(0)
})

test('los datos fijos quedan cargados', async () => {
  const app = await conectar('mero_app', await baseNueva())
  const contar = async (tabla: string) => (await app.query(`select count(*)::int n from ${tabla}`)).rows[0].n
  expect(await contar('categorias')).toBe(8)
  expect(await contar('destacados')).toBe(5)
  expect(await contar('ajustes')).toBe(1)
  await app.end()
})

test('ninguna migración usa parámetros, que Postgres no acepta en un CHECK', () => {
  for (const archivo of readdirSync('drizzle').filter((a) => a.endsWith('.sql')))
    expect(readFileSync(`drizzle/${archivo}`, 'utf8')).not.toMatch(/\$\d/)
})

test('cada lista de TypeScript coincide con su CHECK', async () => {
  const app = await conectar('mero_app', await baseNueva())
  const listas = {
    productos_color: valores.COLORES,
    reglas_precio_tipo: valores.TIPOS_DE_REGLA,
    reglas_precio_terminacion: valores.TERMINACIONES,
    consultas_via: valores.VIAS,
    eventos_tipo: valores.TIPOS_DE_EVENTO,
    fotos_almacen: valores.ALMACENES,
    cambios_actor_tipo: valores.TIPOS_DE_ACTOR,
  }
  for (const [nombre, lista] of Object.entries(listas)) {
    const { rows } = await app.query(
      'select pg_get_constraintdef(oid) d from pg_constraint where conname = $1',
      [nombre],
    )
    const enBase = [...rows[0].d.matchAll(/'([^']*)'::text/g)].map((m) => m[1])
    expect(enBase, nombre).toEqual([...lista])
  }
  await app.end()
})
