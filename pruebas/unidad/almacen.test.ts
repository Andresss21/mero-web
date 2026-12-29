import { afterEach, beforeEach, expect, test, vi } from 'vitest'

const blob = vi.hoisted(() => ({ put: vi.fn(), del: vi.fn() }))
vi.mock('@vercel/blob', () => blob)

beforeEach(() => {
  vi.resetModules()
  vi.stubEnv('DATABASE_URL', 'postgres://x@localhost/x')
  vi.stubEnv('BETTER_AUTH_SECRETS', `1:${'x'.repeat(40)}`)
})
afterEach(() => vi.unstubAllEnvs())

test.each([
  ['production', 'prod', { BLOB_READ_WRITE_TOKEN: ['vercel', 'blob', 'rw', 'AbC123', 'x'].join('_') }],
  ['preview', 'prueba', { BLOB_STORE_ID: 'store_AbC123' }],
])('en Vercel (%s) va a Blob, bajo su propio prefijo', async (ambiente, prefijo, claves) => {
  vi.stubEnv('VERCEL_ENV', ambiente)
  for (const [k, v] of Object.entries(claves)) vi.stubEnv(k, v)
  const { AMBIENTE, direccionDe, guardarArchivo } = await import('@/infraestructura/almacen')
  expect(AMBIENTE).toBe(prefijo)
  await guardarArchivo(`${prefijo}/a.webp`, Buffer.from('x'))
  expect(blob.put).toHaveBeenCalledWith(
    `${prefijo}/a.webp`,
    expect.anything(),
    expect.objectContaining({ access: 'public', addRandomSuffix: false }),
  )
  expect(direccionDe(`${prefijo}/a.webp`)).toBe(
    `https://abc123.public.blob.vercel-storage.com/${prefijo}/a.webp`,
  )
})
