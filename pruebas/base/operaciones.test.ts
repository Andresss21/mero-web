import type { Client } from 'pg'
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { fechaLocal } from '@/compartido/funciones/fechas'
import { PERMISOS, type Permiso } from '@/compartido/tipos/permisos'
import type { Resultado } from '@/compartido/tipos/resultado'
import type { Actor } from '@/modulos/acceso'
import { baseNueva, conectar, prepararVariables } from './apoyo'

const falso = vi.hoisted(() => ({ actor: null as Actor | null }))
vi.mock('next/cache', () => ({ updateTag: () => {} }))
vi.mock('@/modulos/acceso', async (original) => ({
  ...(await original<typeof import('@/modulos/acceso')>()),
  sesionActual: async () => falso.actor && { actor: falso.actor, segundoFactor: true },
}))

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const [A, B, C, D, NUEVO] = [1, 2, 3, 4, 5].map(uuid) as [string, string, string, string, string]
const [REGLA, OTRA_REGLA] = [11, 12].map(uuid) as [string, string]
const [ZOTAC, SOLA] = [21, 22].map(uuid) as [string, string]
const foto = (n: number) => uuid(30 + n)
const persona: Actor = { tipo: 'persona', usuarioId: 'ana', nombre: 'Ana', permisos: PERMISOS }

let sql: Client
type Acciones = typeof import('@/entradas/panel/productos') &
  typeof import('@/entradas/panel/precios') &
  typeof import('@/entradas/panel/marcas') &
  typeof import('@/entradas/panel/general')
let a: Acciones

beforeAll(async () => {
  const nombre = await baseNueva()
  prepararVariables(nombre)
  sql = await conectar('postgres', nombre)
  a = {
    ...(await import('@/entradas/panel/productos')),
    ...(await import('@/entradas/panel/precios')),
    ...(await import('@/entradas/panel/marcas')),
    ...(await import('@/entradas/panel/general')),
  }
})
afterAll(() => sql.end())

/**
 * Monitores, en orden: A y B en catálogo; C fuera, con todo; D fuera, sin foto ni precio.
 * A ocupa el puesto 1. A y C usan REGLA (30 %, con envío, .95).
 */
beforeEach(async () => {
  falso.actor = persona
  await sql.query(`
    drop trigger if exists falla on cambios;
    update destacados set producto_id = null; update ajustes set inventario_activo = false;
    truncate cambios, productos, marcas, reglas_precio, fotos, "user" cascade;
    insert into destacados (puesto) select generate_series(1, 5) on conflict do nothing;
    insert into "user" (id, name, email) values ('ana', 'Ana', 'ana@example.com'), ('eva', 'Eva', 'eva@example.com');
    insert into marcas (id, nombre, clave) values ('${ZOTAC}', 'Zotac', 'zotac'), ('${SOLA}', 'Sola', 'sola');
    insert into fotos (id, almacen, ruta_grande, ruta_chica, ancho, alto, libre_desde)
      select ('00000000-0000-4000-8000-0000000000' || 30 + n)::uuid, 'ejemplo', n || '-g', n || '-c', 10, 10,
        case when n > 3 then '2026-01-01'::timestamptz end from generate_series(1, 5) n;
    insert into reglas_precio (id, nombre, tipo, valor, valor_por_producto, incluye_envio, terminacion) values
      ('${REGLA}', 'Estándar', 'porcentaje', 3000, false, true, '95'),
      ('${OTRA_REGLA}', 'Fija', 'monto', 1500, true, true, 'exacta');
    insert into productos (id, nombre, marca_id, categoria_id, foto_id, precio_centavos, ancho_caja, en_catalogo, posicion) values
      ('${A}', 'A', '${ZOTAC}', 'monitores', '${foto(1)}', 27995, 38, true, 1),
      ('${B}', 'B', null, 'monitores', '${foto(2)}', 10000, 38, true, 2),
      ('${C}', 'C', null, 'monitores', '${foto(3)}', 12495, 38, false, 3),
      ('${D}', 'D', null, 'monitores', null, null, 38, false, 4);
    insert into producto_costos (producto_id, costo_centavos, envio_centavos, regla_id) values
      ('${A}', 20500, 1000, '${REGLA}'), ('${B}', 8000, null, null), ('${C}', 8950, 600, '${REGLA}');
    insert into existencias values ('${A}', 3);
    update destacados set producto_id = '${A}' where puesto = 1;
  `)
})

/** Todo lo que guarda la base, menos lo que cambia siempre. */
async function todo({ conVersion = false } = {}) {
  const ver = (t: string, quitar: string[]) =>
    `(select jsonb_agg(to_jsonb(t) - '{${quitar.join(',')}}'::text[] order by to_jsonb(t)->>'id', to_jsonb(t)->>'producto_id', to_jsonb(t)->>'puesto') from ${t} t)`
  const v = conVersion ? [] : ['version', 'creada_en', 'creado_en', 'actualizado_en']
  const { rows } = await sql.query(`select
    (select jsonb_agg(to_jsonb(p) - '{${['posicion', ...v].join(',')}}'::text[] order by categoria_id, posicion) from productos p) productos,
    ${ver('producto_costos', [])} costos, ${ver('existencias', [])} existencias, ${ver('reglas_precio', v)} reglas,
    ${ver('marcas', v)} marcas, (select jsonb_agg(producto_id order by puesto) from destacados) portada,
    ${ver('ajustes', [])} ajustes,
    (select jsonb_agg(jsonb_build_object('id', id, 'libre', libre_desde is not null) order by id) from fotos) fotos`)
  // Un producto sin costos puede no tener fila o tenerla vacía: es lo mismo.
  rows[0].costos = rows[0].costos.filter((c: Record<string, unknown>) => c.costo_centavos !== null)
  return rows[0]
}
const cambios = async () => (await sql.query('select * from cambios order by creado_en')).rows
const producto = async (id: string) =>
  (
    await sql.query(
      `select p.*, c.costo_centavos, c.regla_id, c.valor_propio, e.unidades from productos p
       left join producto_costos c on c.producto_id = p.id left join existencias e on e.producto_id = p.id where p.id = $1`,
      [id],
    )
  ).rows[0]
const portada = async () =>
  (await sql.query('select producto_id from destacados order by puesto')).rows.map((r) => r.producto_id)
const orden = async (c = 'monitores') =>
  (await sql.query('select nombre from productos where categoria_id = $1 order by posicion', [c])).rows
    .map((r) => r.nombre)
    .join('')
const libre = async (n: number) =>
  (await sql.query('select libre_desde from fotos where id = $1', [foto(n)])).rows[0].libre_desde !== null
const manana = () => fechaLocal(new Date(Date.now() + 86_400_000))

type Ficha = Parameters<Acciones['guardarProducto']>[0]
const ficha = (cambio: Partial<Ficha> = {}): Ficha => ({
  id: A,
  version: 1,
  nombre: 'A',
  marca: { id: ZOTAC },
  descripcion: '',
  categoriaId: 'monitores',
  fotoId: foto(1),
  color: 'azul',
  anchoCaja: 38,
  enCatalogo: true,
  ...cambio,
})
const nueva = (cambio: Partial<Ficha> = {}): Ficha => ({
  ...ficha({ id: NUEVO, nombre: 'N', marca: null, fotoId: foto(4), ...cambio }),
  version: undefined,
})
const conRegla = {
  modo: 'regla',
  costoCentavos: 20500,
  envioCentavos: 1000,
  reglaId: REGLA,
  valorPropio: null,
  precioVistoCentavos: 27995,
} as const
const directo = (precioCentavos: number | null) =>
  ({ modo: 'directo', costoCentavos: null, envioCentavos: null, precioCentavos }) as const
const regla = (cambio = {}) => ({
  id: REGLA,
  version: 1,
  nombre: 'Estándar',
  tipo: 'porcentaje' as const,
  valor: 5000,
  valorPorProducto: false,
  incluyeEnvio: true,
  terminacion: '95' as const,
  productos: [
    { id: A, version: 1 },
    { id: C, version: 1 },
  ],
  salen: [],
  ...cambio,
})
const v1 = (...ids: string[]) => ids.map((id) => ({ id, version: 1 }))

/** Una llamada que funciona de cada operación. */
const TODAS: Record<string, () => Promise<Resultado<unknown>>> = {
  'agregar producto': () =>
    a.guardarProducto(
      nueva({
        precio: directo(5000),
        puesto: 1,
        ocupanteVisto: A,
        unidades: 2,
        descuento: { centavos: 100, fin: null },
      }),
    ),
  'editar producto': () =>
    a.guardarProducto(
      ficha({
        nombre: 'A2',
        fotoId: foto(4),
        unidades: null,
        precio: directo(9900),
        puesto: 3,
        ocupanteVisto: null,
      }),
    ),
  'cambiar de categoría y sacar': () => a.guardarProducto(ficha({ categoriaId: 'redes', enCatalogo: false })),
  rotar: () =>
    a.rotarProductos([
      { id: A, version: 1, enCatalogo: false },
      { id: C, version: 1, enCatalogo: true },
    ]),
  ordenar: () => a.ordenarCategoria({ categoriaId: 'monitores', antes: [A, B], despues: [B, A] }),
  portada: () => a.guardarPortada({ antes: [A, null, null, null, null], despues: [B, A, null, null, null] }),
  descontar: () =>
    a.aplicarDescuento({ productos: v1(A, B), tipo: 'porcentaje', valor: 1000, termina: manana() }),
  'crear regla': () =>
    a.guardarRegla({ ...regla({ id: uuid(13), nombre: 'Nueva', productos: v1(A) }), version: undefined }),
  'editar regla': () => a.guardarRegla(regla({ productos: v1(A), salen: v1(C) })),
  'eliminar regla': () => a.eliminarRegla({ id: REGLA, version: 1 }),
  'crear marcas': () => a.crearMarcas({ nombres: ['MSI', 'zotac', 'Msi', 'Acer'] }),
  'editar marca': () => a.editarMarca({ id: ZOTAC, version: 1, nombre: 'Zotac Gaming', activa: false }),
  'borrar marca': () => a.borrarMarca({ id: SOLA, version: 1 }),
  inventario: () => a.cambiarInventario({ activo: true, antes: false }),
}

describe.each(Object.entries(TODAS))('%s', (_, hacer) => {
  test('guarda y anota un cambio; deshacerlo deja todo como estaba', async () => {
    const antes = await todo()
    const r = await hacer()
    expect(r).toMatchObject({ ok: true, cambio: { id: expect.any(String) } })
    expect(await todo()).not.toEqual(antes)
    expect(await cambios()).toHaveLength(1)

    const cambioId = (r as { cambio: { id: string } }).cambio.id
    expect(await a.deshacerCambio({ cambioId })).toMatchObject({ ok: true })
    expect(await todo()).toEqual(antes)
    expect(await cambios()).toMatchObject([
      { id: cambioId },
      { revierte_id: cambioId, operacion: 'deshacerCambio' },
    ])
    expect(await a.deshacerCambio({ cambioId })).toMatchObject({ codigo: 'DESHACER_RECHAZADO' })
  })

  test('si falla al final, no queda nada', async () => {
    const antes = await todo({ conVersion: true })
    await sql.query(`
      create or replace function falla() returns trigger language plpgsql as $$ begin raise 'prueba'; end $$;
      create trigger falla before insert on cambios for each row execute function falla()`)
    const consola = vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(await hacer()).toMatchObject({ ok: false, codigo: 'INTERNO' })
    consola.mockRestore()
    expect(await todo({ conVersion: true })).toEqual(antes)
  })

  test('ocho a la vez: se guarda una sola', async () => {
    const r = await Promise.all(Array.from({ length: 8 }, hacer))
    expect(await cambios()).toHaveLength(1)
    for (const x of r) if (!x.ok) expect(['CONFLICTO', 'YA_EXISTE', 'NO_EXISTE']).toContain(x.codigo)
  })
})

describe('producto', () => {
  test('uno nuevo queda de primero, con su precio, y su foto pasa a estar en uso', async () => {
    const r = await a.guardarProducto(nueva({ precio: conRegla, marca: { nueva: 'zo-tac' } }))
    expect(r).toMatchObject({
      datos: {
        version: 1,
        precioCentavos: 27995,
        marcaId: ZOTAC,
        foto: { grande: '/ejemplo/4-g' },
        interno: { reglaId: REGLA },
      },
    })
    expect(await orden()).toBe('NABCD')
    expect(await libre(4)).toBe(false)
  })

  test('crea la marca que no existe y la conserva al deshacer', async () => {
    const r = await a.guardarProducto(nueva({ enCatalogo: false, marca: { nueva: 'Kolink' } }))
    await a.deshacerCambio({ cambioId: (r as { cambio: { id: string } }).cambio.id })
    expect(await producto(NUEVO)).toBeUndefined()
    expect((await sql.query(`select 1 from marcas where clave = 'kolink'`)).rowCount).toBe(1)
    expect(await libre(4)).toBe(true)
  })

  test('lo que no viene no se toca', async () => {
    await a.guardarProducto(ficha({ nombre: 'Otro' }))
    expect(await producto(A)).toMatchObject({
      precio_centavos: 27995,
      regla_id: REGLA,
      unidades: 3,
      version: 2,
    })
    expect((await portada())[0]).toBe(A)
  })

  test('guardar lo mismo no anota nada', async () => {
    const r = await a.guardarProducto(ficha())
    expect(r).toMatchObject({ ok: true, datos: { version: 1 } })
    expect(r).not.toHaveProperty('cambio')
    expect(await cambios()).toEqual([])
  })

  test.each<[string, Partial<Ficha>, object]>([
    ['sin foto', { fotoId: null }, { codigo: 'INCOMPLETO', mensaje: 'Falta: foto.' }],
    ['sin precio', { fotoId: null, precio: directo(null) }, { mensaje: 'Falta: foto, precio.' }],
    ['versión vieja', { version: 9 }, { codigo: 'CONFLICTO' }],
    ['ya no existe', { id: uuid(99) }, { codigo: 'NO_EXISTE' }],
    ['foto de otro', { fotoId: foto(2) }, { codigo: 'VALIDACION', campos: { fotoId: expect.any(String) } }],
    [
      'foto que no está',
      { fotoId: uuid(99) },
      { codigo: 'VALIDACION', campos: { fotoId: expect.any(String) } },
    ],
    [
      'marca borrada',
      { marca: { id: uuid(99) } },
      { codigo: 'VALIDACION', campos: { marca: expect.any(String) } },
    ],
    [
      'categoría inventada',
      { categoriaId: 'x' },
      { codigo: 'VALIDACION', campos: { categoriaId: expect.any(String) } },
    ],
    ['regla con otro precio', { precio: { ...conRegla, precioVistoCentavos: 1 } }, { codigo: 'CONFLICTO' }],
    ['regla eliminada', { precio: { ...conRegla, reglaId: uuid(99) } }, { codigo: 'CONFLICTO' }],
    [
      'descuento mayor',
      { descuento: { centavos: 27995, fin: null } },
      { campos: { descuento: expect.any(String) } },
    ],
    [
      'fecha pasada',
      { descuento: { centavos: 1, fin: '2020-01-01T00:00' } },
      { campos: { 'descuento.fin': 'La fecha ya pasó.' } },
    ],
    [
      'fecha imposible',
      { descuento: { centavos: 1, fin: '2030-02-31T00:00' } },
      { campos: { 'descuento.fin': 'La fecha no es válida.' } },
    ],
    ['puesto ocupado por otro', { puesto: 2, ocupanteVisto: B }, { codigo: 'CONFLICTO' }],
    ['puesto fuera del catálogo', { puesto: 2, enCatalogo: false }, { codigo: 'VALIDACION' }],
  ])('rechaza: %s', async (_, cambio, respuesta) => {
    const antes = await todo({ conVersion: true })
    expect(await a.guardarProducto(ficha(cambio))).toMatchObject({ ok: false, ...respuesta })
    expect(await todo({ conVersion: true })).toEqual(antes)
  })

  test('sacarlo del catálogo libera su puesto', async () => {
    await a.guardarProducto(ficha({ enCatalogo: false }))
    expect(await portada()).toEqual([null, null, null, null, null])
  })

  test('la fecha se guarda en hora de El Salvador', async () => {
    await a.guardarProducto(ficha({ descuento: { centavos: 500, fin: '2099-01-31T18:00' } }))
    expect((await producto(A)).descuento_fin.toISOString()).toBe('2099-02-01T00:00:00.000Z')
  })
})

describe('rotación, orden y portada', () => {
  test('rota, libera puestos y conserva las posiciones', async () => {
    expect(await TODAS.rotar!()).toMatchObject({ datos: { salieron: 1, entraron: 1, puestosLibres: [1] } })
    expect(await orden()).toBe('ABCD')
  })

  test('si uno no puede entrar, no se mueve ninguno', async () => {
    const antes = await todo({ conVersion: true })
    const r = await a.rotarProductos([
      { id: A, version: 1, enCatalogo: false },
      { id: D, version: 1, enCatalogo: true },
    ])
    expect(r).toMatchObject({ codigo: 'INCOMPLETO', mensaje: 'Falta completar: D (foto, precio).' })
    expect(await todo({ conVersion: true })).toEqual(antes)
  })

  test('ordenar deja en su lugar a los que están fuera y no estorba a una ficha abierta', async () => {
    await sql.query(`update productos set posicion = 0 where id = '${C}'`)
    expect(await TODAS.ordenar!()).toMatchObject({ ok: true })
    expect(await orden()).toBe('CBAD')
    expect(await a.guardarProducto(ficha({ nombre: 'Otro' }))).toMatchObject({ ok: true })
  })

  test('ordenar una lista que ya cambió da conflicto; con otros productos, no valida', async () => {
    expect(
      await a.ordenarCategoria({ categoriaId: 'monitores', antes: [B, A], despues: [A, B] }),
    ).toMatchObject({
      codigo: 'CONFLICTO',
    })
    expect(
      await a.ordenarCategoria({ categoriaId: 'monitores', antes: [A, B], despues: [A, C] }),
    ).toMatchObject({
      codigo: 'VALIDACION',
    })
  })

  test('la portada rechaza repetidos y productos fuera del catálogo', async () => {
    const antes = [A, null, null, null, null]
    expect(await a.guardarPortada({ antes, despues: [A, A, null, null, null] })).toMatchObject({
      codigo: 'VALIDACION',
    })
    expect(await a.guardarPortada({ antes, despues: [A, C, null, null, null] })).toMatchObject({
      codigo: 'CONFLICTO',
    })
    expect(await a.guardarPortada({ antes: [B, null, null, null, null], despues: antes })).toMatchObject({
      codigo: 'CONFLICTO',
    })
  })
})

describe('precios', () => {
  test('el descuento se guarda en centavos y omite al que no tiene precio', async () => {
    const r = await a.aplicarDescuento({ productos: v1(A, B, D), tipo: 'porcentaje', valor: 1000 })
    expect(r).toMatchObject({ datos: { aplicados: 2, omitidos: [D] } })
    expect((await producto(A)).descuento_centavos).toBe(2800)
    expect((await producto(D)).version).toBe(1)
    expect(await a.quitarDescuento({ productos: [{ id: A, version: 2 }, ...v1(D)] })).toMatchObject({
      datos: { cambiados: 1 },
    })
    expect((await producto(A)).descuento_centavos).toBeNull()
  })

  test('un descuento que nadie admite no se guarda', async () => {
    expect(await a.aplicarDescuento({ productos: v1(B), tipo: 'monto', valor: 10000 })).toMatchObject({
      codigo: 'VALIDACION',
    })
  })

  test('cambiar la regla recalcula sus productos y deja el precio a los que salen', async () => {
    const r = await a.guardarRegla(regla({ productos: v1(A), salen: v1(C) }))
    expect(r).toMatchObject({ datos: { preciosCambiados: 1, regla: { version: 2, valor: 5000 } } })
    expect(await producto(A)).toMatchObject({ precio_centavos: 32295, version: 2 })
    expect(await producto(C)).toMatchObject({ precio_centavos: 12495, regla_id: null })
  })

  test('valor propio de cada producto', async () => {
    await a.guardarRegla(
      regla({
        id: OTRA_REGLA,
        tipo: 'monto',
        valor: 1500,
        valorPorProducto: true,
        terminacion: 'exacta',
        productos: [{ id: B, version: 1, valorPropio: 700 }],
      }),
    )
    expect(await producto(B)).toMatchObject({ precio_centavos: 8700, valor_propio: 700 })
  })

  test('no guarda una regla que olvida un producto, ni la que deja sin precio al catálogo', async () => {
    expect(await a.guardarRegla(regla({ productos: v1(A) }))).toMatchObject({ codigo: 'CONFLICTO' })
    await sql.query(`update producto_costos set costo_centavos = null where producto_id = '${B}'`)
    expect(await a.guardarRegla(regla({ productos: v1(A, B, C) }))).toMatchObject({ codigo: 'INCOMPLETO' })
    expect(await a.guardarRegla(regla({ productos: v1(A, C), salen: v1(A) }))).toMatchObject({
      codigo: 'VALIDACION',
    })
  })

  test('un precio imposible se rechaza sin error interno', async () => {
    expect(await a.guardarRegla(regla({ valor: 2_000_000_000 }))).toMatchObject({ codigo: 'VALIDACION' })
  })
})

test('una marca en uso no se borra; crear varias separa las que ya estaban', async () => {
  expect(await a.borrarMarca({ id: ZOTAC, version: 1 })).toMatchObject({ codigo: 'EN_USO' })
  const r = await TODAS['crear marcas']!()
  expect(r).toMatchObject({
    datos: { creadas: [{ nombre: 'MSI', version: 1 }, { nombre: 'Acer' }], existentes: [{ id: ZOTAC }] },
  })
})

describe('deshacer', () => {
  const rotar = async () => ((await TODAS.rotar!()) as { cambio: { id: string } }).cambio.id
  const rechazado = async (cambioId: string) => {
    const antes = await todo({ conVersion: true })
    expect(await a.deshacerCambio({ cambioId })).toMatchObject({ codigo: 'DESHACER_RECHAZADO' })
    expect(await todo({ conVersion: true })).toEqual(antes)
  }

  test('no, si alguien tocó algo después', async () => {
    const cambioId = await rotar()
    await a.guardarProducto(ficha({ version: 2, enCatalogo: false, nombre: 'Otro' }))
    await rechazado(cambioId)
  })
  test('no, si el puesto ya es de otro', async () => {
    const cambioId = await rotar()
    await a.guardarPortada({ antes: [null, null, null, null, null], despues: [C, null, null, null, null] })
    await rechazado(cambioId)
  })
  test('no, si es de otra persona', async () => {
    const cambioId = await rotar()
    falso.actor = { ...persona, usuarioId: 'eva' }
    await rechazado(cambioId)
  })
  test('no, después de una hora', async () => {
    const cambioId = await rotar()
    await sql.query(`update cambios set creado_en = now() - interval '61 minutes'`)
    await rechazado(cambioId)
  })
  test('no, si la regla a la que vuelve ya calcula otro precio', async () => {
    const r = await a.guardarProducto(ficha({ precio: directo(9900) }))
    await a.guardarRegla(regla({ productos: v1(C) }))
    await rechazado((r as { cambio: { id: string } }).cambio.id)
  })
  test('no, si alguien usó la marca creada', async () => {
    const r = await a.crearMarcas({ nombres: ['Kolink'] })
    const datos = r as { cambio: { id: string }; datos: { creadas: { id: string }[] } }
    await a.guardarProducto(ficha({ marca: { id: datos.datos.creadas[0]!.id } }))
    await rechazado(datos.cambio.id)
  })
  test('reordenar otra cosa después no lo impide, y se respeta el orden nuevo', async () => {
    const r = await a.guardarProducto(ficha({ nombre: 'Otro' }))
    await TODAS.ordenar!()
    expect(await a.deshacerCambio({ cambioId: (r as { cambio: { id: string } }).cambio.id })).toMatchObject({
      ok: true,
    })
    expect(await orden()).toBe('BACD')
  })
})

describe('permisos según lo que de verdad cambia', () => {
  const solo = (...permisos: Permiso[]) => (falso.actor = { ...persona, permisos })

  test('con permiso de catálogo no se cambian precios ni puestos', async () => {
    solo('catalogo:escribir')
    for (const cambio of [
      { precio: directo(1) },
      { descuento: { centavos: 1, fin: null } },
      { puesto: 2, ocupanteVisto: null } as const,
    ])
      expect(await a.guardarProducto(ficha(cambio))).toMatchObject({ codigo: 'SIN_PERMISO' })
    expect(await a.guardarProducto(ficha({ nombre: 'Otro' }))).toMatchObject({
      ok: true,
      datos: { interno: null },
    })
    expect(await a.rotarProductos([{ id: B, version: 1, enCatalogo: false }])).toMatchObject({ ok: true })
  })

  test('deshacer pide el permiso de lo que restaura', async () => {
    const r = await TODAS['eliminar regla']!()
    solo('panel:leer', 'catalogo:escribir')
    const cambioId = (r as { cambio: { id: string } }).cambio.id
    expect(await a.deshacerCambio({ cambioId })).toMatchObject({ codigo: 'SIN_PERMISO' })
    expect((await producto(A)).regla_id).toBeNull()
  })

  test('sin permiso de costos, el panel no los envía', async () => {
    const completo = await a.obtenerPanel()
    expect(completo).toMatchObject({
      datos: {
        productos: [
          { id: A, interno: { costoCentavos: 20500 }, foto: { id: foto(1) } },
          { id: B },
          { id: C },
          { id: D, foto: null },
        ],
        reglas: [{ id: REGLA }, { id: OTRA_REGLA }],
        marcas: [
          { nombre: 'Sola', productos: 0 },
          { nombre: 'Zotac', productos: 1 },
        ],
        portada: [A, null, null, null, null],
        inventarioActivo: false,
      },
    })
    solo('panel:leer')
    const texto = JSON.stringify(await a.obtenerPanel())
    expect(texto).not.toMatch(/costoCentavos|Estándar|20500/)
  })
})
