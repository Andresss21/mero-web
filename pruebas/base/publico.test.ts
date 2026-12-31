import type { Client } from 'pg'
import { afterAll, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'
import { crearCodigo } from '@/compartido/funciones/codigo'
import type { PedidoDeVerificar, Registro } from '@/compartido/tipos/consultas'
import { baseNueva, conectar, prepararVariables } from './apoyo'

const falso = vi.hoisted(() => ({ despues: [] as (() => unknown)[], duracion: null as unknown }))
vi.mock('next/server', () => ({ after: (f: () => unknown) => falso.despues.push(f) }))
vi.mock('next/cache', () => ({
  cacheTag: () => {},
  cacheLife: (d: unknown) => (falso.duracion = d),
}))

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const [A, B, FUERA, NADIE] = [1, 2, 3, 99].map(uuid) as [string, string, string, string]
/** Valores que no aparecen en ninguna otra parte: si salen, hay una fuga. */
const PRIVADO = { costo: 7313731, envio: 7313732, propio: 7313733, unidades: 7313734 }

let sql: Client
let publica: typeof import('@/lecturas/publica')
let rutas: Record<'verificar' | 'registro', (s: Request) => Promise<Response>>

beforeAll(async () => {
  const nombre = await baseNueva()
  prepararVariables(nombre)
  sql = await conectar('postgres', nombre)
  publica = await import('@/lecturas/publica')
  rutas = {
    verificar: (await import('@/app/api/publico/verificar/route')).POST,
    registro: (await import('@/app/api/publico/registro/route')).POST,
  }
})
afterAll(() => sql.end())

beforeEach(async () => {
  falso.despues = []
  await sql.query(`
    update destacados set producto_id = null;
    delete from consultas; delete from eventos; delete from productos; delete from reglas_precio; delete from fotos; delete from marcas;
    insert into marcas (id, nombre, clave) values ('${uuid(20)}', 'Zotac', 'zotac'), ('${uuid(21)}', 'Sin productos', 'sinproductos');
    insert into fotos (id, almacen, ruta_grande, ruta_chica, ancho, alto, credito)
      select ('00000000-0000-4000-8000-00000000003' || n)::uuid, 'ejemplo', n || '-g', n || '-c', 10, 10, 'Autor' from generate_series(1, 3) n;
    insert into productos (id, nombre, marca_id, categoria_id, foto_id, precio_centavos, ancho_caja, en_catalogo, posicion) values
      ('${A}', 'A', '${uuid(20)}', 'monitores', '${uuid(31)}', 10000, 38, true, 2),
      ('${B}', 'B', null, 'monitores', '${uuid(32)}', 5000, 38, true, 1),
      ('${FUERA}', 'Escondido', null, 'monitores', '${uuid(33)}', 100, 38, false, 3);
    insert into reglas_precio (id, nombre, tipo, valor, valor_por_producto, incluye_envio, terminacion)
      values ('${uuid(40)}', 'Regla secreta', 'monto', 1, true, true, 'exacta');
    insert into producto_costos values ('${A}', ${PRIVADO.costo}, ${PRIVADO.envio}, '${uuid(40)}', ${PRIVADO.propio});
    insert into existencias values ('${A}', ${PRIVADO.unidades});
    update destacados set producto_id = '${B}' where puesto = 2;
  `)
})
const descontar = (centavos: number, fin: string | null) =>
  sql.query(
    `update productos set descuento_centavos = $1, descuento_fin = now() + $2::interval where id = '${A}'`,
    [centavos, fin],
  )

const enviar = async (ruta: keyof typeof rutas, cuerpo: unknown, cabeceras: Record<string, string> = {}) => {
  const r = await rutas[ruta](
    new Request(`http://localhost:3000/api/publico/${ruta}`, {
      method: 'POST',
      headers: {
        host: 'localhost:3000',
        origin: 'http://localhost:3000',
        'content-type': 'application/json',
        ...cabeceras,
      },
      body: typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo),
    }),
  )
  const texto = await r.text()
  return { estado: r.status, texto, datos: texto && JSON.parse(texto) }
}

describe('catálogo', () => {
  test('trae lo publicado, en orden, y nada más', async () => {
    const c = await publica.obtenerCatalogo()
    expect(c.productos.map((p) => p.id)).toEqual([B, A])
    expect(c.productos[1]).toEqual({
      id: A,
      nombre: 'A',
      descripcion: '',
      marcaId: uuid(20),
      categoriaId: 'monitores',
      precioCentavos: 10000,
      descuento: null,
      color: 'azul',
      anchoCaja: 38,
      fotos: [
        {
          grande: '/ejemplo/1-g',
          chica: '/ejemplo/1-c',
          ancho: 10,
          alto: 10,
          credito: { texto: 'Autor', url: null },
        },
      ],
      puesto: null,
    })
    expect(c.productos[0]!.puesto).toBe(2)
    expect(c.marcas).toEqual([{ id: uuid(20), nombre: 'Zotac' }])
    expect(c.categorias).toHaveLength(8)
  })

  test('un descuento vence sin editar nada', async () => {
    await descontar(1500, '1 hour')
    expect((await publica.obtenerCatalogo()).productos[1]!.descuento).toEqual({
      centavos: 1500,
      fin: expect.any(String),
    })
    const { revalidate } = falso.duracion as { revalidate: number }
    expect(revalidate).toBeGreaterThan(3590)
    expect(revalidate).toBeLessThanOrEqual(3600)

    vi.useFakeTimers({ now: Date.now() + 3_601_000, toFake: ['Date'] })
    try {
      expect((await publica.obtenerCatalogo()).productos[1]!.descuento).toBeNull()
      expect((await publica.preciosDeAhora([A])).get(A)!.centavos).toBe(10000)
    } finally {
      vi.useRealTimers()
    }
  })

  test('un descuento mayor que el precio se omite', async () => {
    await descontar(10000, null)
    expect((await publica.obtenerCatalogo()).productos[1]!.descuento).toBeNull()
  })

  test.each([
    [null, 86_400, 2_592_000],
    [90_000, 86_400, 2_592_000],
    [5_000, 5_000, 5_300],
    [10, 300, 600],
  ])('si vence en %s s, se vuelve a generar a los %s', (faltan, revalidate, expire) => {
    expect(publica.duracion(faltan === null ? null : 1e12 + faltan * 1000, 1e12)).toMatchObject({
      revalidate,
      expire,
    })
  })
})

describe('verificar', () => {
  const linea = (id: string, precioVistoCentavos: number, cantidad = 1) => ({
    id,
    cantidad,
    precioVistoCentavos,
  })

  test('dice qué sigue igual, qué cambió y qué ya no está', async () => {
    await descontar(1500, '1 hour')
    const pedido: PedidoDeVerificar = {
      lineas: [linea(A, 10000, 2), linea(B, 5000), linea(FUERA, 100), linea(NADIE, 100)],
    }
    expect(await enviar('verificar', pedido)).toMatchObject({
      estado: 200,
      datos: {
        lineas: [
          { id: A, estado: 'cambio_precio', precioCentavos: 8500 },
          { id: B, estado: 'vigente', precioCentavos: 5000 },
          { id: FUERA, estado: 'retirado' },
          { id: NADIE, estado: 'retirado' },
        ],
        totalCentavos: 22000,
      },
    })
  })

  test('503 si la base falla', async () => {
    const consola = vi.spyOn(console, 'error').mockImplementation(() => {})
    await sql.query('alter view catalogo_publico rename to otra')
    expect((await enviar('verificar', { lineas: [linea(A, 1)] })).estado).toBe(503)
    await sql.query('alter view otra rename to catalogo_publico')
    consola.mockRestore()
  })

  test.each<[string, unknown]>([
    ['vacío', { lineas: [] }],
    ['repetido', { lineas: [linea(A, 1), linea(A, 1)] }],
    ['diez unidades', { lineas: [linea(A, 1, 10)] }],
    ['51 líneas', { lineas: Array.from({ length: 51 }, (_, i) => linea(uuid(i + 100), 1)) }],
    ['campo de más', { lineas: [linea(A, 1)], extra: 1 }],
    ['id con SQL', { lineas: [linea("' or 1=1 --", 1)] }],
    ['no es JSON', '{'],
    ['más de 8 KB', JSON.stringify({ lineas: [linea(A, 1)] }) + ' '.repeat(8192)],
  ])('400: %s', async (_, cuerpo) => {
    expect(await enviar('verificar', cuerpo)).toMatchObject({ estado: 400, texto: '' })
  })
})

test('desde otro sitio o sin JSON no se atiende', async () => {
  for (const ruta of ['verificar', 'registro'] as const) {
    expect((await enviar(ruta, {}, { origin: 'https://otro.example' })).estado).toBe(403)
    expect((await enviar(ruta, {}, { 'content-type': 'text/plain' })).estado).toBe(400)
  }
})

describe('registro', () => {
  const caja = (cambio = {}) => ({
    tipo: 'consulta',
    id: crypto.randomUUID(),
    codigo: crearCodigo(),
    via: 'caja',
    lineas: [{ id: A, cantidad: 2 }],
    ...cambio,
  })
  const registrar = async (dato: unknown) => {
    const { estado, texto } = await enviar('registro', dato)
    for (const f of falso.despues.splice(0)) await f()
    return `${estado}${texto}`
  }
  const consultas = async () => (await sql.query('select * from consultas order by creada_en')).rows
  const lineas = async () => (await sql.query('select * from consulta_productos order by linea')).rows
  const eventos = async () => (await sql.query('select tipo, termino from eventos')).rows

  test('guarda la caja con el nombre y el precio del servidor', async () => {
    await descontar(1500, '1 hour')
    expect(
      await registrar(
        caja({
          lineas: [
            { id: A, cantidad: 2 },
            { id: NADIE, cantidad: 1 },
          ],
        }),
      ),
    ).toBe('204')
    expect(await consultas()).toMatchObject([{ via: 'caja', total_centavos: 17000 }])
    expect(await lineas()).toMatchObject([
      { producto_id: A, nombre: 'A', precio_centavos: 8500, cantidad: 2 },
    ])
    expect(await lineas()).toHaveLength(1)
  })

  test('responde lo mismo si se descarta, y no guarda nada', async () => {
    const consola = vi.spyOn(console, 'error').mockImplementation(() => {})
    for (const id of [NADIE, FUERA])
      expect(await registrar(caja({ lineas: [{ id, cantidad: 1 }] }))).toBe('204')
    const otro = { ...caja(), lineas: undefined, via: 'otro_modelo', categoriaId: 'inventada' }
    expect(await registrar(otro)).toBe('204')
    expect(await registrar({ tipo: 'busqueda_sin_resultado', id: uuid(1), termino: 'yo@correo.com' })).toBe(
      '204',
    )
    expect(consola).not.toHaveBeenCalled()
    consola.mockRestore()
    expect(await consultas()).toEqual([])
    expect(await eventos()).toEqual([])
  })

  test('un reintento o un código repetido no duplica', async () => {
    const primera = caja()
    await registrar(primera)
    await registrar(primera)
    await registrar(caja({ codigo: primera.codigo }))
    expect(await consultas()).toHaveLength(1)
    expect(await lineas()).toHaveLength(1)
  })

  test('presupuesto, otro modelo y contacto, sin teléfonos ni correos', async () => {
    const base = () => ({ tipo: 'consulta' as const, id: crypto.randomUUID(), codigo: crearCodigo() })
    const datos: Registro[] = [
      {
        ...base(),
        via: 'presupuesto',
        busca: 'Una PC completa',
        uso: 'llamame al 7000-0000',
        montoCentavos: 80000,
      },
      { ...base(), via: 'otro_modelo', categoriaId: 'redes', termino: '  Router TÍPICO ' },
      { ...base(), via: 'contacto' },
    ]
    for (const d of datos) expect(await registrar(d)).toBe('204')
    expect(await consultas()).toMatchObject([
      { via: 'presupuesto', busca: 'Una PC completa', uso: null, monto_centavos: 80000 },
      { via: 'otro_modelo', categoria_id: 'redes', termino: 'router tipico' },
      { via: 'contacto', total_centavos: null },
    ])
  })

  test.each([
    ['RTX 5090', 'rtx 5090'],
    ['x'.repeat(80), 'x'.repeat(60)],
    ['7000 0000', undefined],
    ['+503 7000.0000', undefined],
    ['   ', undefined],
  ])('búsqueda %j', async (termino, guardado) => {
    await registrar({ tipo: 'busqueda_sin_resultado', id: uuid(1), termino })
    expect((await eventos())[0]?.termino).toBe(guardado)
  })

  test('pasado el tope de la hora se descarta en silencio', async () => {
    await sql.query(
      `insert into consultas (id, codigo, via) select uuidv7(), 'M-' || translate(lpad(n::text, 5, 'Z'), '01', 'AB'), 'contacto' from generate_series(1, 200) n`,
    )
    await sql.query(
      `insert into eventos (id, tipo) select uuidv7(), 'caja_iniciada' from generate_series(1, 500)`,
    )
    expect(await registrar(caja())).toBe('204')
    expect(await registrar({ tipo: 'caja_iniciada', id: uuid(1) })).toBe('204')
    expect(await registrar({ tipo: 'busqueda_sin_resultado', id: uuid(2), termino: 'gtx' })).toBe('204')
    expect(await consultas()).toHaveLength(200)
    expect(await eventos()).toHaveLength(501)
  })

  test.each<[string, unknown]>([
    ['código mal formado', caja({ codigo: 'M-00000' })],
    ['vía inventada', caja({ via: 'x' })],
    ['precio puesto por el navegador', caja({ lineas: [{ id: A, cantidad: 1, precioCentavos: 1 }] })],
    ['contacto con líneas', caja({ via: 'contacto' })],
    ['tipo inventado', { tipo: 'x', id: A }],
  ])('400: %s', async (_, dato) => {
    expect(await registrar(dato)).toBe('400')
    expect(await consultas()).toEqual([])
  })
})

test('ningún dato privado sale por la página ni por sus rutas', async () => {
  const salidas = [
    JSON.stringify(await publica.obtenerCatalogo()),
    (await enviar('verificar', { lineas: [{ id: A, cantidad: 1, precioVistoCentavos: 1 }] })).texto,
  ].join()
  for (const valor of Object.values(PRIVADO)) expect(salidas).not.toContain(String(valor))
  expect(salidas).not.toMatch(/costo|envio|regla|propio|unidades|secreta|version|Escondido/i)
})

describe('métricas', () => {
  test('vacías', async () => {
    const { obtenerMetricas } = await import('@/lecturas/metricas')
    const m = await obtenerMetricas()
    expect(m.semanas.map((s) => s.mensajes)).toEqual([0, 0, 0, 0])
    expect(m).toMatchObject({
      vias: [],
      cajas: { iniciadas: 0, terminadas: 0, porcentaje: null },
      noEncuentran: [],
      masPedidos: [],
      sinConsultas: [{ nombre: 'A' }, { nombre: 'B' }],
      presupuesto: { usos: [], montoMasFrecuente: null },
      ultimos: [],
    })
  })

  test('cuentan por semana de El Salvador y dejan fuera lo viejo', async () => {
    const lunes = `(date_trunc('week', now() at time zone 'America/El_Salvador') at time zone 'America/El_Salvador')`
    await sql.query(`
      insert into consultas (id, codigo, via, total_centavos, uso, monto_centavos, creada_en) values
        ('${uuid(51)}', 'M-22222', 'caja', 25000, null, null, ${lunes}),
        ('${uuid(52)}', 'M-22223', 'caja', 5000, null, null, ${lunes} - interval '1 second'),
        ('${uuid(53)}', 'M-22224', 'presupuesto', null, 'jugar', 80000, ${lunes} - interval '3 weeks'),
        ('${uuid(54)}', 'M-22225', 'presupuesto', null, 'estudiar', 50000, ${lunes} - interval '3 weeks 1 second');
      insert into consulta_productos values
        ('${uuid(51)}', 1, '${A}', 'A', 10000, 2), ('${uuid(51)}', 2, null, 'Borrado', 5000, 1), ('${uuid(52)}', 1, null, 'Borrado', 5000, 4);
      insert into eventos (id, tipo, termino) values
        (uuidv7(), 'caja_iniciada', null), (uuidv7(), 'caja_iniciada', null), (uuidv7(), 'caja_iniciada', null),
        (uuidv7(), 'busqueda_sin_resultado', 'gtx'), (uuidv7(), 'busqueda_sin_resultado', 'gtx'), (uuidv7(), 'busqueda_sin_resultado', 'ups')`)
    const { obtenerMetricas } = await import('@/lecturas/metricas')
    const m = await obtenerMetricas()
    expect(m.semanas.map((s) => s.mensajes)).toEqual([1, 0, 1, 1])
    expect(new Date(m.semanas[3]!.inicio).getUTCDay()).toBe(1)
    expect(m).toMatchObject({
      vias: [
        { via: 'caja', mensajes: 2 },
        { via: 'presupuesto', mensajes: 1 },
      ],
      cajas: { iniciadas: 3, terminadas: 2, porcentaje: 67 },
      noEncuentran: [
        { termino: 'gtx', veces: 2 },
        { termino: 'ups', veces: 1 },
      ],
      masPedidos: [
        { id: null, nombre: 'Borrado', unidades: 5 },
        { id: A, nombre: 'A', unidades: 2 },
      ],
      sinConsultas: [{ nombre: 'B' }],
      presupuesto: { usos: [{ uso: 'jugar', pedidos: 1 }], montoMasFrecuente: 80000 },
    })
    expect(m.ultimos).toHaveLength(4)
    expect(m.ultimos[0]).toMatchObject({
      codigo: 'M-22222',
      productos: [{ nombre: 'A', cantidad: 2 }, { nombre: 'Borrado' }],
    })
    expect(m.ultimos[0]).not.toHaveProperty('id')
  })
})
