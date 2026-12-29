import { randomBytes, scryptSync } from 'node:crypto'
import { expect, test } from 'vitest'
import { cifrarClave, comprobarClave } from '@/modulos/acceso/claves'

test('cifra con sal propia y comprueba', async () => {
  const [a, b] = await Promise.all([cifrarClave('contraseña de prueba'), cifrarClave('contraseña de prueba')])
  expect(a).toMatch(/^scrypt\$ln=17,r=8,p=1\$/)
  expect(a).not.toBe(b)
  expect(await comprobarClave({ hash: a, password: 'contraseña de prueba' })).toBe(true)
  expect(await comprobarClave({ hash: a, password: 'contrasena de prueba' })).toBe(false)
  // La ñ escrita como n y tilde.
  expect(await comprobarClave({ hash: a, password: 'contraseña de prueba'.normalize('NFD') })).toBe(true)
})

test('una clave guardada con otro costo se comprueba con el suyo', async () => {
  const sal = randomBytes(16)
  const hash = scryptSync('vieja', sal, 64, { N: 2 ** 14, r: 8, p: 1 })
  const guardada = `scrypt$ln=14,r=8,p=1$${sal.toString('base64')}$${hash.toString('base64')}`
  expect(await comprobarClave({ hash: guardada, password: 'vieja' })).toBe(true)
})

test.each(['', 'scrypt$ln=17,r=8,p=1$$', 'texto', 'scrypt$ln=14,r=8,p=1$AAAA$AAAA'])(
  'un hash dañado (%j) no deja entrar',
  async (hash) => expect(await comprobarClave({ hash, password: '' })).toBe(false),
)
