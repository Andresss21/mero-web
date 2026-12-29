import { createHmac } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import type { Client } from 'pg'
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import type { Resultado } from '@/compartido/tipos/resultado'
import { baseNueva, conectar, prepararVariables } from './apoyo'

const falso = vi.hoisted(() => ({ headers: new Headers() }))
vi.mock('next/headers', () => ({ headers: async () => falso.headers }))
vi.mock('next/cache', () => ({ updateTag: () => {} }))

const SITIO = 'http://localhost:3000'
const CORREO = 'persona@example.com'
const CLAVE = 'una clave larga de prueba'

let sql: Client
let hash: string
let acceso: typeof import('@/modulos/acceso')
let conPermiso: typeof import('@/seguridad/con-permiso').conPermiso

beforeAll(async () => {
  const nombre = await baseNueva()
  prepararVariables(nombre)
  sql = await conectar('postgres', nombre)
  acceso = await import('@/modulos/acceso')
  hash = await (await import('@/modulos/acceso/claves')).cifrarClave(CLAVE)
  ;({ conPermiso } = await import('@/seguridad/con-permiso'))
})
afterAll(() => sql.end())
beforeEach(async () => {
  await sql.query('truncate "user", verification, rate_limit, eventos_seguridad cascade')
  falso.headers = new Headers()
})

/** Un navegador: guarda las cookies y las envía. */
class Navegador {
  cookies = new Map<string, string>()
  constructor(readonly ip = '203.0.113.7') {}

  async pedir(ruta: string, cuerpo?: object, extra: { metodo?: string; origen?: string } = {}) {
    const r = await acceso.atenderAcceso(
      new Request(`${SITIO}/api/auth${ruta}`, {
        method: extra.metodo ?? (cuerpo ? 'POST' : 'GET'),
        headers: {
          'content-type': 'application/json',
          origin: extra.origen ?? SITIO,
          cookie: this.cookie(),
          'x-vercel-forwarded-for': this.ip,
        },
        body: cuerpo && JSON.stringify(cuerpo),
      }),
    )
    for (const c of r.headers.getSetCookie()) {
      const [, nombre, valor] = /^([^=]+)=([^;]*)/.exec(c)!
      if (/max-age=0/i.test(c)) this.cookies.delete(nombre!)
      else this.cookies.set(nombre!, valor!)
    }
    const texto = await r.text()
    return { estado: r.status, texto, datos: texto ? JSON.parse(texto) : null, headers: r.headers }
  }
  cookie = () => [...this.cookies].map(([n, v]) => `${n}=${v}`).join('; ')
  entrar = (clave = CLAVE, correo = CORREO) =>
    this.pedir('/sign-in/email', { email: correo, password: clave })
  /** Lo que responde una pantalla o una acción con las cookies de este navegador. */
  permiso = async () => {
    falso.headers = new Headers({ cookie: this.cookie() })
    return conPermiso('panel:leer').then(
      () => 'bien',
      (e) => e.codigo,
    )
  }
}

const invitado = async () => {
  const token = (await acceso.invitar(CORREO, 'Persona')).split('#')[1]!
  return token
}
/** Una persona con su clave ya escrita, sin repetir el cifrado en cada prueba. */
const conClave = async () => {
  await sql.query(`insert into "user" (id, name, email, role) values ('p', 'Persona', $1, 'gestion')`, [
    CORREO,
  ])
  await sql.query(
    `insert into account (id, account_id, provider_id, user_id, password) values ('c', 'p', 'credential', 'p', $1)`,
    [hash],
  )
}
const eventos = async () =>
  (
    await sql.query(
      'select tipo, usuario_id is not null as con_usuario, host(ip) ip from eventos_seguridad order by id',
    )
  ).rows
const tipos = async () => (await eventos()).map((e) => e.tipo)
/** Lo que mostraría la aplicación del celular (RFC 6238), sin usar el código de la librería. */
function codigoDe(uri: string) {
  const bits = [...new URL(uri).searchParams.get('secret')!]
    .map((c) => 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(c).toString(2).padStart(5, '0'))
    .join('')
  const secreto = Buffer.from((bits.match(/.{8}/g) ?? []).map((b) => parseInt(b, 2)))
  const contador = Buffer.alloc(8)
  contador.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)))
  const hash = createHmac('sha1', secreto).update(contador).digest()
  const n = hash.readUInt32BE(hash.at(-1)! & 15) & 0x7fffffff
  return String(n % 1_000_000).padStart(6, '0')
}

const conFactor = async () => {
  await conClave()
  const n = new Navegador()
  await n.entrar()
  const alta = await n.pedir('/two-factor/enable', { password: CLAVE })
  await n.pedir('/two-factor/verify-totp', { code: codigoDe(alta.datos.totpURI) })
  return { n, alta: alta.datos as { totpURI: string; backupCodes: string[] } }
}

describe('invitación', () => {
  test('el enlace sirve una sola vez y no se guarda legible', async () => {
    const enlace = await acceso.invitar(CORREO, 'Persona')
    expect(enlace).toMatch(/^http:\/\/localhost:3000\/panel\/clave#[\w-]{43}$/)
    const token = enlace.split('#')[1]!
    const { rows } = await sql.query('select * from verification')
    expect(rows).toHaveLength(1)
    expect(JSON.stringify(rows)).not.toContain(token)
    expect(rows[0].expires_at - Date.now()).toBeGreaterThan(47.9 * 3_600_000)
    expect(rows[0].expires_at - Date.now()).toBeLessThanOrEqual(48 * 3_600_000)

    const n = new Navegador()
    expect((await n.entrar('')).estado).toBe(401)
    expect((await n.pedir('/reset-password', { token, newPassword: CLAVE })).estado).toBe(200)
    expect((await n.pedir('/reset-password', { token, newPassword: CLAVE })).datos.code).toBe('INVALID_TOKEN')
    expect((await n.entrar()).estado).toBe(200)
    expect(await n.permiso()).toBe('bien')
    expect(await tipos()).toEqual(['invitacion', 'ingreso_fallido', 'clave_cambiada', 'ingreso'])
  })

  test('vencida no sirve; una nueva anula la anterior', async () => {
    const primera = await invitado()
    const segunda = await invitado()
    const n = new Navegador()
    expect((await n.pedir('/reset-password', { token: primera, newPassword: CLAVE })).estado).toBe(400)
    await sql.query("update verification set expires_at = now() - interval '1 second'")
    expect((await n.pedir('/reset-password', { token: segunda, newPassword: CLAVE })).estado).toBe(400)
  })

  test('dos usos a la vez: gana uno', async () => {
    const token = await invitado()
    const r = await Promise.all(
      [1, 2, 3].map((i) =>
        new Navegador(`203.0.113.${i}`).pedir('/reset-password', { token, newPassword: `${CLAVE} ${i}` }),
      ),
    )
    expect(r.filter((x) => x.estado === 200)).toHaveLength(1)
  })

  test('pide 15 caracteres y cierra las sesiones anteriores', async () => {
    await conClave()
    const n = new Navegador()
    await n.entrar()
    const token = await invitado()
    expect((await n.pedir('/reset-password', { token, newPassword: 'x'.repeat(14) })).datos.code).toBe(
      'PASSWORD_TOO_SHORT',
    )
    expect(await n.permiso()).toBe('bien')
    await n.pedir('/reset-password', { token, newPassword: 'x'.repeat(15) })
    expect(await n.permiso()).toBe('SIN_SESION')
  })
})

describe('ingreso', () => {
  test('la respuesta no trae el token y la cookie no la lee un script', async () => {
    await conClave()
    const n = new Navegador()
    const r = await n.entrar()
    const [{ token }] = (await sql.query('select token from session')).rows
    expect(r.texto).toBe('{}')
    expect((await n.pedir('/get-session')).texto).toBe('{}')
    const cookie = r.headers.getSetCookie().join()
    expect(cookie).toContain(encodeURIComponent(token))
    expect(cookie).toMatch(/HttpOnly/i)
    expect(cookie).toMatch(/SameSite=Lax/i)
  })

  test('responde igual exista o no el correo', async () => {
    await conClave()
    const n = new Navegador()
    const mala = await n.entrar('otra clave cualquiera')
    const nadie = await n.entrar(CLAVE, 'nadie@example.com')
    expect([mala.estado, mala.texto]).toEqual([nadie.estado, nadie.texto])
    const fallidos = (await eventos()).filter((e) => e.tipo === 'ingreso_fallido')
    expect(fallidos).toEqual(
      Array(2).fill({ tipo: 'ingreso_fallido', con_usuario: false, ip: '203.0.113.7' }),
    )
    expect(JSON.stringify((await sql.query('select * from eventos_seguridad')).rows)).not.toContain(
      'example.com',
    )
  })

  test('tras cinco intentos por minuto se corta, solo para esa dirección, y no llena la bitácora', async () => {
    await conClave()
    const n = new Navegador()
    const estados = []
    for (let i = 0; i < 7; i++) estados.push((await n.entrar('mala')).estado)
    expect(estados).toEqual([401, 401, 401, 401, 401, 429, 429])
    expect((await tipos()).filter((t) => t === 'ingreso_fallido')).toHaveLength(5)
    expect((await new Navegador('203.0.113.8').entrar()).estado).toBe(200)
  })

  test('rechaza una solicitud desde otro sitio', async () => {
    await conClave()
    const n = new Navegador()
    await n.entrar()
    const r = await n.pedir('/sign-out', {}, { origen: 'https://otro.example' })
    expect(r.estado).toBe(403)
    expect(await n.permiso()).toBe('bien')
  })

  test('salir borra la sesión en la base', async () => {
    await conClave()
    const n = new Navegador()
    await n.entrar()
    const copia = new Navegador()
    copia.cookies = new Map(n.cookies)
    await n.pedir('/sign-out', {})
    expect(await copia.permiso()).toBe('SIN_SESION')
    expect((await eventos()).at(-1)).toMatchObject({ tipo: 'salida', con_usuario: true })
  })

  test('una sesión de más de 30 días no sirve aunque siga en uso', async () => {
    await conClave()
    const n = new Navegador()
    await n.entrar()
    await sql.query("update session set created_at = now() - interval '31 days'")
    expect(await n.permiso()).toBe('SIN_SESION')
  })
})

describe('rutas cerradas', () => {
  test('todo lo que Better Auth trae y no se usa responde 404', async () => {
    await conClave()
    const n = new Navegador()
    await n.entrar()
    const { auth } = await import('@/modulos/acceso/auth')
    const rutas = Object.values(
      auth.api as unknown as Record<string, { path?: string; options?: { method?: unknown } }>,
    )
      .filter((e) => e.path)
      .flatMap((e) =>
        [e.options?.method ?? ['GET', 'POST']].flat().map((m) => ({ metodo: String(m), ruta: e.path! })),
      )
    expect(rutas.length).toBeGreaterThan(40)
    const abiertas = []
    for (const { metodo, ruta } of rutas) {
      const r = await n.pedir(ruta.replace(/:\w+/g, 'x'), metodo === 'GET' ? undefined : {}, { metodo })
      if (r.estado !== 404) abiertas.push(`${metodo} ${ruta}`)
    }
    expect(abiertas.sort()).toEqual([
      'GET /get-session',
      'POST /reset-password',
      'POST /sign-in/email',
      'POST /sign-out',
      'POST /two-factor/enable',
      'POST /two-factor/verify-backup-code',
      'POST /two-factor/verify-totp',
    ])
  })

  test.each([
    '/admin/list-users/',
    '//admin/list-users',
    '/sign-in/../admin/list-users',
    '/%61dmin/list-users',
  ])('%s tampoco entra', async (ruta) => expect((await new Navegador().pedir(ruta)).estado).toBe(404))
})

describe('segundo factor', () => {
  test('después de la clave no hay sesión hasta escribir el código', async () => {
    const { alta } = await conFactor()
    const n = new Navegador('203.0.113.20')
    expect((await n.entrar()).datos).toEqual({ twoFactorRedirect: true })
    expect(await n.permiso()).toBe('SIN_SESION')
    expect((await n.pedir('/two-factor/verify-totp', { code: '000000' })).estado).toBe(401)
    expect(await n.permiso()).toBe('SIN_SESION')
    expect((await n.pedir('/two-factor/verify-totp', { code: codigoDe(alta.totpURI) })).estado).toBe(200)
    expect(await n.permiso()).toBe('bien')
    expect((await eventos()).slice(-2)).toMatchObject([
      { tipo: 'factor_fallido', con_usuario: true },
      { tipo: 'ingreso', con_usuario: true },
    ])
    expect(await tipos()).toContain('factor_configurado')
  })

  test('un código de respaldo sirve una vez', async () => {
    const { alta } = await conFactor()
    const usar = async (ip: string) => {
      const n = new Navegador(ip)
      await n.entrar()
      return (await n.pedir('/two-factor/verify-backup-code', { code: alta.backupCodes[0] })).estado
    }
    expect(await usar('203.0.113.21')).toBe(200)
    expect(await usar('203.0.113.22')).toBe(401)
  })

  test('no se puede marcar un dispositivo de confianza', async () => {
    const { alta } = await conFactor()
    const n = new Navegador('203.0.113.23')
    await n.entrar()
    const code = codigoDe(alta.totpURI)
    expect((await n.pedir('/two-factor/verify-totp', { code, trustDevice: true })).estado).toBe(400)
  })

  test('el secreto y los códigos se guardan cifrados', async () => {
    const { alta } = await conFactor()
    const guardado = JSON.stringify((await sql.query('select * from two_factor')).rows)
    for (const c of alta.backupCodes) expect(guardado).not.toContain(c)
  })

  test('reiniciarlo cierra las sesiones y deja entrar solo con la clave', async () => {
    const { n } = await conFactor()
    expect(await n.permiso()).toBe('bien')
    await acceso.reiniciarFactor(CORREO)
    expect(await n.permiso()).toBe('SIN_SESION')
    const otro = new Navegador('203.0.113.24')
    expect((await otro.entrar()).datos).toEqual({})
    expect(await otro.permiso()).toBe('bien')
  })

  test('si el ambiente lo exige, sin él no se pasa', async () => {
    const { variables } = await import('@/infraestructura/variables')
    await conClave()
    const n = new Navegador()
    await n.entrar()
    variables.EXIGIR_SEGUNDO_FACTOR = 'si'
    try {
      expect(await n.permiso()).toBe('FALTA_SEGUNDO_FACTOR')
    } finally {
      variables.EXIGIR_SEGUNDO_FACTOR = 'no'
    }
  })
})

test('quitar a una persona la saca enseguida y conserva la bitácora', async () => {
  await conClave()
  const n = new Navegador()
  await n.entrar()
  await acceso.quitar(CORREO)
  expect(await n.permiso()).toBe('SIN_SESION')
  expect((await n.entrar()).estado).toBe(401)
  for (const tabla of ['"user"', 'session', 'account', 'verification'])
    expect((await sql.query(`select * from ${tabla}`)).rows, tabla).toEqual([])
  expect(await tipos()).toEqual(['ingreso', 'persona_quitada', 'ingreso_fallido'])
})

test('cada acción y lectura del panel exige sesión y permiso', async () => {
  const carpeta = 'src/entradas/panel'
  const archivos = readdirSync(carpeta).filter((a) =>
    /^'use server'/m.test(readFileSync(`${carpeta}/${a}`, 'utf8')),
  )
  expect(archivos.length).toBeGreaterThan(0)
  const modulos = import.meta.glob<Record<string, (x: unknown) => Promise<Resultado<unknown>>>>(
    '../../src/entradas/panel/*.ts',
  )
  await conClave()
  const n = new Navegador()
  await n.entrar()
  await sql.query(`update "user" set role = 'sin permisos'`)
  for (const archivo of archivos)
    for (const [nombre, llamar] of Object.entries(await modulos[`../../${carpeta}/${archivo}`]!())) {
      falso.headers = new Headers()
      expect(await llamar({}), nombre).toMatchObject({ ok: false, codigo: 'SIN_SESION' })
      falso.headers = new Headers({ cookie: n.cookie() })
      expect(await llamar({}), nombre).toMatchObject({ ok: false, codigo: 'SIN_PERMISO' })
    }
  expect(await tipos()).toContain('sin_permiso')
})
