import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Client } from 'pg'
import sharp from 'sharp'
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { PERMISOS } from '@/compartido/tipos/permisos'
import type { Actor } from '@/modulos/acceso'
import { baseNueva, conectar, prepararVariables } from './apoyo'

const falso = vi.hoisted(() => ({ actor: null as Actor | null, despues: [] as (() => unknown)[] }))
vi.mock('next/server', () => ({ after: (f: () => unknown) => falso.despues.push(f) }))
vi.mock('next/cache', () => ({ updateTag: () => {} }))
vi.mock('@/modulos/acceso', async (original) => ({
  ...(await original<typeof import('@/modulos/acceso')>()),
  sesionActual: async () => falso.actor && { actor: falso.actor, segundoFactor: true },
}))

const persona: Actor = { tipo: 'persona', usuarioId: null, nombre: 'Prueba', permisos: PERMISOS }
const carpeta = mkdtempSync(join(tmpdir(), 'mero-fotos-'))
let sql: Client
let POST: (solicitud: Request) => Promise<Response>

beforeAll(async () => {
  const nombre = await baseNueva()
  prepararVariables(nombre)
  vi.spyOn(process, 'cwd').mockReturnValue(carpeta)
  sql = await conectar('postgres', nombre)
  ;({ POST } = await import('@/app/api/panel/fotos/route'))
})
afterAll(async () => {
  vi.restoreAllMocks()
  await sql.end()
  rmSync(carpeta, { recursive: true, force: true })
})
beforeEach(async () => {
  await sql.query('update destacados set producto_id = null; delete from productos; delete from fotos')
  rmSync(join(carpeta, 'public'), { recursive: true, force: true })
  Object.assign(falso, { actor: persona, despues: [] })
})

const lienzo = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 4, background: { r: 200, g: 20, b: 60, alpha: 0.5 } } })
const subir = async (cuerpo: Buffer | string, cabeceras: Record<string, string> = {}) => {
  const r = await POST(
    new Request('http://localhost:3000/api/panel/fotos', {
      method: 'POST',
      headers: { host: 'localhost:3000', origin: 'http://localhost:3000', ...cabeceras },
      body: typeof cuerpo === 'string' ? cuerpo : new Uint8Array(cuerpo),
    }),
  )
  return { estado: r.status, ...(await r.json()) }
}
const filas = async () => (await sql.query('select * from fotos')).rows
const archivos = () => {
  const donde = join(carpeta, 'public/local/fotos')
  return existsSync(donde) ? readdirSync(donde) : []
}
const limpiar = async () => {
  for (const f of falso.despues.splice(0)) await f()
}

test('guarda dos tamaños sin metadatos, derecha y con transparencia', async () => {
  const original = await lienzo(2000, 1000)
    .withExif({ IFD0: { Copyright: 'secreto' }, IFD3: { GPSLatitudeRef: 'N' } })
    .withMetadata({ orientation: 6 })
    .png()
    .toBuffer()
  expect((await sharp(original).metadata()).exif).toBeDefined()

  const r = await subir(original)
  expect(r).toMatchObject({ estado: 200, ok: true, datos: { ancho: 600, alto: 1200, credito: null } })
  const [fila, ...otras] = await filas()
  expect(otras).toEqual([])
  expect(fila).toMatchObject({ id: r.datos.id, almacen: 'blob', libre_desde: expect.any(Date) })
  for (const [url, ancho, alto] of [
    [r.datos.grande, 600, 1200],
    [r.datos.chica, 320, 640],
  ]) {
    const bytes = readFileSync(join(carpeta, 'public', url))
    expect(await sharp(bytes).metadata()).toMatchObject({
      format: 'webp',
      width: ancho,
      height: alto,
      hasAlpha: true,
    })
    expect((await sharp(bytes).metadata()).exif).toBeUndefined()
    expect(bytes.includes('secreto')).toBe(false)
  }
})

test('no agranda una foto chica; admite JPG y WebP', async () => {
  for (const imagen of [lienzo(300, 200).jpeg(), lienzo(300, 200).webp()])
    expect(await subir(await imagen.toBuffer())).toMatchObject({ datos: { ancho: 300, alto: 200 } })
})

describe('rechaza sin guardar nada', () => {
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><script>alert(1)</script></svg>'
  test.each<[string, () => Promise<Buffer | string>]>([
    ['un texto', async () => 'hola'],
    ['nada', async () => ''],
    ['un SVG', async () => svg],
    ['un GIF', () => lienzo(10, 10).gif().toBuffer()],
    ['un TIFF', () => lienzo(10, 10).tiff().toBuffer()],
    ['un PNG cortado', async () => (await lienzo(500, 500).png().toBuffer()).subarray(0, 120)],
    ['más de 40 megapíxeles', () => lienzo(8000, 5001).png().toBuffer()],
    ['más de 4 MB', async () => Buffer.alloc(4 * 1024 * 1024 + 1)],
  ])('%s', async (_, cuerpo) => {
    expect(await subir(await cuerpo())).toMatchObject({
      estado: 400,
      codigo: 'VALIDACION',
      campos: { foto: expect.any(String) },
    })
    expect(await filas()).toEqual([])
    expect(archivos()).toEqual([])
  })

  test('sin sesión, sin permiso o desde otro sitio', async () => {
    const foto = await lienzo(10, 10).png().toBuffer()
    for (const origin of ['https://otro.example', 'null', ''])
      expect(await subir(foto, { origin })).toMatchObject({ estado: 403, codigo: 'SIN_PERMISO' })
    falso.actor = { ...persona, permisos: ['panel:leer'] }
    expect(await subir(foto)).toMatchObject({ estado: 403, codigo: 'SIN_PERMISO' })
    falso.actor = null
    expect(await subir(foto)).toMatchObject({ estado: 401, codigo: 'SIN_SESION' })
    expect(await filas()).toEqual([])
  })

  test('si la base falla, borra los archivos', async () => {
    await sql.query('alter table fotos add constraint prueba check (ancho <> 77)')
    const consola = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(await subir(await lienzo(77, 10).png().toBuffer())).toMatchObject({
      estado: 500,
      codigo: 'INTERNO',
    })
    consola.mockRestore()
    await sql.query('alter table fotos drop constraint prueba')
    expect(archivos()).toEqual([])
  })
})

describe('limpieza', () => {
  const vieja = async () => {
    const { datos } = await subir(await lienzo(20, 20).png().toBuffer())
    falso.despues = []
    await sql.query(`update fotos set libre_desde = now() - interval '8 days' where id = $1`, [datos.id])
    return datos.id as string
  }
  const quedan = async () => (await filas()).map((f) => f.id).sort()

  test('borra las de más de siete días y sus archivos; conserva las demás', async () => {
    await vieja()
    const { datos: reciente } = await subir(await lienzo(20, 20).png().toBuffer())
    await limpiar()
    expect(await quedan()).toEqual([reciente.id])
    expect(archivos().every((a) => a.startsWith(reciente.id))).toBe(true)
    expect(archivos()).toHaveLength(2)
  })

  test('no toca las de otro ambiente ni las de ejemplo', async () => {
    await sql.query(`insert into fotos (almacen, ruta_grande, ruta_chica, ancho, alto, libre_desde) values
      ('blob', 'prod/fotos/x', 'prod/fotos/y', 1, 1, '2020-01-01'), ('ejemplo', 'local/x', 'local/y', 1, 1, '2020-01-01')`)
    await subir(await lienzo(20, 20).png().toBuffer())
    await limpiar()
    expect(await filas()).toHaveLength(3)
  })

  test('conserva una que volvió a usarse', async () => {
    const id = await vieja()
    const { guardarProducto } = await import('@/entradas/panel/productos')
    const r = await guardarProducto({
      id: crypto.randomUUID(),
      nombre: 'X',
      marca: null,
      descripcion: '',
      categoriaId: 'redes',
      fotoId: id,
      color: 'azul',
      anchoCaja: 20,
      enCatalogo: false,
    })
    expect(r).toMatchObject({ ok: true, datos: { foto: { id } } })
    // Guardar deja pendiente vencer otra vez la caché: aquí solo interesa la limpieza de fotos.
    falso.despues = []
    await subir(await lienzo(20, 20).png().toBuffer())
    await limpiar()
    expect(await quedan()).toContain(id)
    expect(archivos()).toHaveLength(4)
  })
})
