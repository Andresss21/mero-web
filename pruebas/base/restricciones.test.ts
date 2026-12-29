import type { Client } from 'pg'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { baseNueva, conectar } from './apoyo'

const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const [publicado, borrador, regla, foto, otraFoto, marca, consulta, cambio] = [1, 2, 3, 4, 5, 6, 7, 8].map(
  uuid,
)
const nuevo = uuid(99)
const largo = (n: number) => 'x'.repeat(n)

const producto = (campos: string, valores: string) =>
  `insert into productos (id, categoria_id, ancho_caja, posicion, ${campos}) values ('${nuevo}', 'monitores', 38, 9, ${valores})`
const editar = (cambios: string, id = publicado) => `update productos set ${cambios} where id = '${id}'`
const reglaCon = (nombre: string, tipo: string, valor: number, terminacion: string) =>
  `insert into reglas_precio values ('${nuevo}', '${nombre}', '${tipo}', ${valor}, true, true, '${terminacion}')`
const costos = (cambios: string) => `update producto_costos set ${cambios} where producto_id = '${publicado}'`
const consultaCon = (campo: string, valor: string) =>
  `insert into consultas (id, codigo, via, ${campo}) values ('${nuevo}', 'M-22222', 'caja', ${valor})`
const categoria = (id: string, nombre: string, corto: string, frase: string, ancho: number) =>
  `insert into categorias values ('${id}', '${nombre}', '${corto}', '${frase}', ${ancho}, 9)`
const fotoCon = (almacen: string, grande: string, chica: string, ancho: number, alto: number) =>
  `insert into fotos (almacen, ruta_grande, ruta_chica, ancho, alto) values ('${almacen}', '${grande}', '${chica}', ${ancho}, ${alto})`

/** Restricción → instrucciones que debe rechazar. Las escribe la aplicación, salvo donde no tiene permiso. */
const casos: Record<string, string[]> = {
  // Portada
  destacados_producto_en_catalogo: [
    `update destacados set producto_id = '${borrador}' where puesto = 2`,
    editar('en_catalogo = false'),
  ],
  destacados_producto_unico: [`update destacados set producto_id = '${publicado}' where puesto = 2`],
  destacados_en_catalogo: ['update destacados set en_catalogo = false where puesto = 3'],
  destacados_puesto: ['update destacados set puesto = 6 where puesto = 5'],
  destacados_pkey: ['update destacados set puesto = 1 where puesto = 5'],
  // Catálogo
  productos_publicable: [editar('en_catalogo = true', borrador), editar('precio_centavos = null')],
  productos_foto_unica: [editar(`foto_id = '${foto}'`, borrador)],
  productos_foto: [`delete from fotos where id = '${foto}'`],
  productos_marca: [`delete from marcas where id = '${marca}'`],
  productos_categoria: [editar(`categoria_id = 'inventada'`)],
  productos_pkey: [
    `insert into productos (id, nombre, categoria_id, ancho_caja, posicion) values ('${publicado}', 'x', 'redes', 30, 1)`,
  ],
  productos_nombre: [producto('nombre', `'  '`), producto('nombre', `'${largo(121)}'`)],
  productos_descripcion: [editar(`descripcion = '${largo(501)}'`)],
  productos_precio: [editar('precio_centavos = 0')],
  productos_descuento: [editar('descuento_centavos = 0')],
  productos_fin_con_descuento: [editar('descuento_fin = now()')],
  productos_color: [editar(`color = 'naranja'`)],
  productos_ancho_caja: [editar('ancho_caja = 7'), editar('ancho_caja = 56')],
  marcas_clave_unica: [`insert into marcas (nombre, clave) values ('Tp link', 'tplink')`],
  marcas_clave: [`insert into marcas (nombre, clave) values ('X', 'X1')`],
  marcas_nombre: [
    `insert into marcas (nombre, clave) values (' X', 'x')`,
    `insert into marcas (nombre, clave) values ('', 'x')`,
    `insert into marcas (nombre, clave) values ('${largo(61)}', 'x')`,
  ],
  marcas_pkey: [`insert into marcas (id, nombre, clave) values ('${marca}', 'X', 'x')`],
  categorias_id: [categoria('Mayuscula', 'x', 'x', 'x', 20)],
  categorias_nombre: [categoria('nueva', ' ', 'x', 'x', 20)],
  categorias_nombre_corto: [categoria('nueva', 'x', ' ', 'x', 20)],
  categorias_frase: [categoria('nueva', 'x', 'x', ' ', 20)],
  categorias_ancho_caja: [categoria('nueva', 'x', 'x', 'x', 7)],
  categorias_pkey: [categoria('redes', 'x', 'x', 'x', 20)],
  // Precios
  reglas_precio_nombre: [reglaCon(' ', 'monto', 1, '95'), reglaCon(largo(61), 'monto', 1, '95')],
  reglas_precio_tipo: [reglaCon('x', 'otro', 1, '95')],
  reglas_precio_valor: [reglaCon('x', 'monto', -1, '95')],
  reglas_precio_terminacion: [reglaCon('x', 'monto', 1, '90')],
  reglas_precio_pkey: [`insert into reglas_precio select * from reglas_precio`],
  producto_costos_regla: [`delete from reglas_precio where id = '${regla}'`],
  producto_costos_producto: [`insert into producto_costos (producto_id) values ('${nuevo}')`],
  producto_costos_costo: [costos('costo_centavos = 0')],
  producto_costos_envio: [costos('envio_centavos = -1')],
  producto_costos_valor_propio: [costos('valor_propio = -1')],
  producto_costos_valor_con_regla: [costos('regla_id = null, valor_propio = 5')],
  producto_costos_pkey: ['insert into producto_costos select * from producto_costos'],
  // Inventario
  existencias_unidades: [`insert into existencias values ('${borrador}', -1)`],
  existencias_producto: [`insert into existencias values ('${nuevo}', 1)`],
  existencias_pkey: [`insert into existencias values ('${publicado}', 1)`],
  // Archivos
  fotos_almacen: [fotoCon('disco', 'x', 'y', 1, 1)],
  fotos_ancho: [fotoCon('blob', 'x', 'y', 0, 1)],
  fotos_alto: [fotoCon('blob', 'x', 'y', 1, 0)],
  fotos_ruta_grande_unica: [fotoCon('blob', 'g4', 'y', 1, 1)],
  fotos_ruta_chica_unica: [fotoCon('blob', 'x', 'c4', 1, 1)],
  fotos_pkey: [`update fotos set id = '${foto}' where id = '${otraFoto}'`],
  // Consultas
  consultas_codigo: [
    `insert into consultas (id, codigo, via) values ('${nuevo}', 'M-7K2QI', 'caja')`,
    `insert into consultas (id, codigo, via) values ('${nuevo}', 'M-7K2', 'caja')`,
  ],
  consultas_codigo_unico: [`insert into consultas (id, codigo, via) values ('${nuevo}', 'M-7K2QF', 'caja')`],
  consultas_via: [`insert into consultas (id, codigo, via) values ('${nuevo}', 'M-22222', 'correo')`],
  consultas_total: [consultaCon('total_centavos', '-1')],
  consultas_monto: [consultaCon('monto_centavos', '0')],
  consultas_busca: [consultaCon('busca', `'${largo(61)}'`)],
  consultas_uso: [consultaCon('uso', `'${largo(61)}'`)],
  consultas_termino: [consultaCon('termino', `'${largo(61)}'`)],
  consultas_categoria: [consultaCon('categoria_id', `'inventada'`)],
  consultas_pkey: [`insert into consultas (id, codigo, via) values ('${consulta}', 'M-22222', 'caja')`],
  consulta_productos_cantidad: [
    `insert into consulta_productos values ('${consulta}', 2, null, 'x', 1, 0)`,
    `insert into consulta_productos values ('${consulta}', 2, null, 'x', 1, 10)`,
  ],
  consulta_productos_consulta: [`insert into consulta_productos values ('${nuevo}', 1, null, 'x', 1, 1)`],
  consulta_productos_producto: [
    `insert into consulta_productos values ('${consulta}', 2, '${nuevo}', 'x', 1, 1)`,
  ],
  consulta_productos_pkey: [`insert into consulta_productos values ('${consulta}', 1, null, 'x', 1, 1)`],
  eventos_tipo: [`insert into eventos (id, tipo) values ('${nuevo}', 'otro')`],
  eventos_termino: [
    `insert into eventos (id, tipo, termino) values ('${nuevo}', 'busqueda_sin_resultado', '${largo(61)}')`,
  ],
  eventos_termino_solo_en_busqueda: [
    `insert into eventos (id, tipo) values ('${nuevo}', 'busqueda_sin_resultado')`,
    `insert into eventos (id, tipo, termino) values ('${nuevo}', 'caja_iniciada', 'x')`,
  ],
  eventos_pkey: [`insert into eventos (id, tipo) values ('${uuid(9)}', 'caja_iniciada')`],
  // Bitácora
  ajustes_una_fila: ['insert into ajustes (id) values (2)'],
  ajustes_pkey: ['insert into ajustes (id) values (1)'],
  cambios_actor_tipo: [
    `insert into cambios (operacion, resumen, antes, despues, actor_tipo, actor_nombre) values ('x', 'x', '{}', '{}', 'robot', 'x')`,
  ],
  cambios_usuario: [
    `insert into cambios (operacion, resumen, antes, despues, actor_tipo, usuario_id, actor_nombre) values ('x', 'x', '{}', '{}', 'persona', 'nadie', 'x')`,
  ],
  cambios_revierte: [
    `insert into cambios (operacion, resumen, antes, despues, actor_tipo, actor_nombre, revierte_id) values ('x', 'x', '{}', '{}', 'sistema', 'x', '${nuevo}')`,
  ],
  cambios_revierte_unico: [
    `insert into cambios (operacion, resumen, antes, despues, actor_tipo, actor_nombre, revierte_id) values ('x', 'x', '{}', '{}', 'sistema', 'x', '${cambio}')`,
  ],
  cambios_pkey: [
    `insert into cambios (id, operacion, resumen, antes, despues, actor_tipo, actor_nombre) values ('${cambio}', 'x', 'x', '{}', '{}', 'sistema', 'x')`,
  ],
  eventos_seguridad_usuario: [`insert into eventos_seguridad (tipo, usuario_id) values ('x', 'nadie')`],
  eventos_seguridad_pkey: ['insert into eventos_seguridad select * from eventos_seguridad'],
}
/** La aplicación no tiene permiso para escribir aquí: la restricción se prueba con el dueño. */
const comoDueno = /^(categorias|ajustes)_/
/** Solo existe para que destacados la use; no rechaza nada que no rechace antes la clave primaria. */
const sinCaso = ['productos_id_en_catalogo']
const deBetterAuth = ['user', 'session', 'account', 'verification', 'two_factor', 'rate_limit']

let app: Client
let dueno: Client

beforeAll(async () => {
  const base = await baseNueva()
  app = await conectar('mero_app', base)
  dueno = await conectar('mero_migrador', base)
  await app.query(`
    insert into fotos (id, almacen, ruta_grande, ruta_chica, ancho, alto)
      values ('${foto}', 'ejemplo', 'g4', 'c4', 10, 10), ('${otraFoto}', 'ejemplo', 'g5', 'c5', 10, 10);
    insert into marcas (id, nombre, clave) values ('${marca}', 'TP-Link', 'tplink');
    insert into productos (id, nombre, marca_id, categoria_id, foto_id, precio_centavos, ancho_caja, en_catalogo, posicion)
      values ('${publicado}', 'Uno', '${marca}', 'monitores', '${foto}', 27995, 38, true, 1),
             ('${borrador}', 'Dos', null, 'monitores', null, null, 38, false, 2);
    insert into reglas_precio values ('${regla}', 'Estándar', 'porcentaje', 3000, false, true, '95');
    insert into producto_costos values ('${publicado}', 20500, 1000, '${regla}', null);
    insert into existencias values ('${publicado}', 3);
    update destacados set producto_id = '${publicado}' where puesto = 1;
    insert into consultas (id, codigo, via) values ('${consulta}', 'M-7K2QF', 'caja');
    insert into consulta_productos values ('${consulta}', 1, '${publicado}', 'Uno', 27995, 1);
    insert into eventos (id, tipo) values ('${uuid(9)}', 'caja_iniciada');
    insert into "user" (id, name, email) values ('u1', 'Ana', 'ana@ejemplo.test');
    insert into eventos_seguridad (tipo, usuario_id) values ('ingreso', 'u1');
    insert into cambios (id, operacion, resumen, antes, despues, actor_tipo, usuario_id, actor_nombre)
      values ('${cambio}', 'x', 'x', '{}', '{}', 'persona', 'u1', 'Ana');
    insert into cambios (operacion, resumen, antes, despues, actor_tipo, actor_nombre, revierte_id)
      values ('x', 'x', '{}', '{}', 'sistema', 'Sistema', '${cambio}');
  `)
})
afterAll(async () => {
  await app.end()
  await dueno.end()
})

const rechazo = (cliente: Client, sql: string) =>
  cliente.query(sql).then(
    () => 'lo aceptó',
    (e: { constraint?: string; message: string; code: string }) => e,
  )

describe('cada restricción rechaza lo que debe', () => {
  for (const [nombre, instrucciones] of Object.entries(casos))
    test.each(instrucciones)(`${nombre}: %s`, async (sql) => {
      expect(await rechazo(comoDueno.test(nombre) ? dueno : app, sql)).toMatchObject({ constraint: nombre })
    })
})

test('ninguna restricción de la base queda sin caso', async () => {
  const { rows } = await dueno.query<{ conname: string }>(
    `select conname from pg_constraint c join pg_class t on t.oid = c.conrelid
     where c.connamespace = 'public'::regnamespace and contype in ('c', 'u', 'f', 'p') and not (relname = any($1))`,
    [deBetterAuth],
  )
  expect(rows.map((r) => r.conname).sort()).toEqual([...Object.keys(casos), ...sinCaso].sort())
})

describe('la aplicación no puede', () => {
  test.each([
    'create table z (a int)',
    'alter table productos add z int',
    'truncate productos cascade',
    'drop table marcas',
    'delete from destacados where puesto = 5',
    'insert into destacados (puesto) values (4)',
    `update categorias set nombre = 'z'`,
    'delete from ajustes',
    `update cambios set resumen = 'z'`,
    'delete from cambios',
    `update eventos_seguridad set tipo = 'z'`,
    'delete from eventos_seguridad',
    'delete from drizzle.__drizzle_migrations',
    'create role intruso',
  ])('%s', async (sql) => {
    expect(await rechazo(app, sql)).toMatchObject({ code: '42501' })
  })
})

test('una tabla futura también queda al alcance de la aplicación', async () => {
  await dueno.query('create table futura (a int)')
  await app.query('insert into futura values (1)')
})

test('quitar a una persona conserva la bitácora sin su identidad', async () => {
  await app.query(`delete from "user" where id = 'u1'`)
  const { rows } = await app.query(`select usuario_id, actor_nombre from cambios where id = '${cambio}'`)
  expect(rows).toEqual([{ usuario_id: null, actor_nombre: 'Ana' }])
})

test('la vista pública no expone columnas privadas', async () => {
  const { fields, rowCount } = await app.query('select * from catalogo_publico')
  expect(rowCount).toBe(1)
  expect(fields.map((f) => f.name).filter((n) => /costo|envio|regla|valor|unidades/.test(n))).toEqual([])
})
