import { DatabaseError } from 'pg'
import { afterEach, expect, test, vi } from 'vitest'
import { aFalla, ErrorDeNegocio } from '@/infraestructura/errores'

const consola = vi.spyOn(console, 'error').mockImplementation(() => {})
afterEach(() => consola.mockClear())

const dePostgres = (datos: Partial<DatabaseError>) =>
  new Error('insert ... params: 7313731', {
    cause: Object.assign(new DatabaseError('valor 7313731', 0, 'error'), datos),
  })

test('un error de negocio conserva su código y su mensaje', () => {
  expect(aFalla(new ErrorDeNegocio('CONFLICTO', 'Otra persona lo cambió.'), 'x')).toEqual({
    ok: false,
    codigo: 'CONFLICTO',
    mensaje: 'Otra persona lo cambió.',
  })
})

test('traduce lo que responde Postgres, aunque Drizzle lo envuelva', () => {
  expect(aFalla(dePostgres({ constraint: 'marcas_clave_unica' }), 'x')).toMatchObject({ codigo: 'YA_EXISTE' })
  expect(aFalla(dePostgres({ code: '55P03' }), 'x')).toMatchObject({ codigo: 'OCUPADO' })
  expect(consola).not.toHaveBeenCalled()
})

test('lo inesperado se registra sin los valores que se guardaban', () => {
  const falla = aFalla(dePostgres({ code: '23514', constraint: 'productos_precio' }), 'accion guardar')
  expect(falla).toMatchObject({ codigo: 'INTERNO' })
  const registrado = String(consola.mock.calls[0]![0])
  expect(registrado).toContain('productos_precio')
  expect(registrado).toContain('accion guardar')
  expect(JSON.stringify(falla) + registrado).not.toContain('7313731')
})
