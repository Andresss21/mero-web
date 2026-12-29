import { sql } from 'drizzle-orm'
import {
  boolean,
  check,
  foreignKey,
  index,
  integer,
  pgTable,
  smallint,
  text,
  unique,
  uuid,
} from 'drizzle-orm/pg-core'
import { COLORES } from '@/compartido/tipos/valores'
import { enLista, entre, instante, largoMaximo, textoLleno, uuidv7 } from '@/infraestructura/columnas'
import { fotos } from '@/modulos/archivos/esquema'

export const marcas = pgTable(
  'marcas',
  {
    id: uuid('id').primaryKey().default(uuidv7),
    nombre: text('nombre').notNull(),
    /** `tplink` para «TP-Link» y «TP Link». La calcula `claveDeMarca()`. */
    clave: text('clave').notNull(),
    activa: boolean('activa').notNull().default(true),
    version: integer('version').notNull().default(1),
    creadaEn: instante('creada_en').notNull().defaultNow(),
  },
  (t) => [
    unique('marcas_clave_unica').on(t.clave),
    check('marcas_nombre', sql`${t.nombre} = btrim(${t.nombre}) and ${textoLleno(t.nombre, 60)}`),
    check('marcas_clave', sql`${t.clave} ~ '^[a-z0-9]+$'`),
  ],
)

export const categorias = pgTable(
  'categorias',
  {
    id: text('id').primaryKey(),
    nombre: text('nombre').notNull(),
    nombreCorto: text('nombre_corto').notNull(),
    frase: text('frase').notNull(),
    anchoCajaInicial: smallint('ancho_caja_inicial').notNull(),
    orden: smallint('orden').notNull(),
    activa: boolean('activa').notNull().default(true),
  },
  (t) => [
    check('categorias_id', sql`${t.id} ~ '^[a-z][a-z0-9_]{1,39}$'`),
    check('categorias_nombre', sql`btrim(${t.nombre}) <> ''`),
    check('categorias_nombre_corto', sql`btrim(${t.nombreCorto}) <> ''`),
    check('categorias_frase', sql`btrim(${t.frase}) <> ''`),
    check('categorias_ancho_caja', entre(t.anchoCajaInicial, 8, 55)),
  ],
)

/** Ninguna columna privada: costo, regla y unidades viven en otras tablas. */
export const productos = pgTable(
  'productos',
  {
    /** Lo genera el navegador: un reintento choca con la clave y no duplica. */
    id: uuid('id').primaryKey(),
    nombre: text('nombre').notNull(),
    marcaId: uuid('marca_id'),
    descripcion: text('descripcion').notNull().default(''),
    categoriaId: text('categoria_id').notNull(),
    fotoId: uuid('foto_id'),
    precioCentavos: integer('precio_centavos'),
    descuentoCentavos: integer('descuento_centavos'),
    descuentoFin: instante('descuento_fin'),
    color: text('color', { enum: COLORES }).notNull().default('azul'),
    anchoCaja: smallint('ancho_caja').notNull(),
    enCatalogo: boolean('en_catalogo').notNull().default(false),
    posicion: integer('posicion').notNull(),
    version: integer('version').notNull().default(1),
    creadoEn: instante('creado_en').notNull().defaultNow(),
    actualizadoEn: instante('actualizado_en').notNull().defaultNow(),
  },
  (t) => [
    foreignKey({ name: 'productos_marca', columns: [t.marcaId], foreignColumns: [marcas.id] }).onDelete(
      'restrict',
    ),
    foreignKey({
      name: 'productos_categoria',
      columns: [t.categoriaId],
      foreignColumns: [categorias.id],
    }).onDelete('restrict'),
    foreignKey({ name: 'productos_foto', columns: [t.fotoId], foreignColumns: [fotos.id] }).onDelete(
      'restrict',
    ),
    unique('productos_foto_unica').on(t.fotoId),
    // La usa la clave compuesta de destacados.
    unique('productos_id_en_catalogo').on(t.id, t.enCatalogo),
    check('productos_nombre', textoLleno(t.nombre, 120)),
    check('productos_descripcion', largoMaximo(t.descripcion, 500)),
    check('productos_precio', sql`${t.precioCentavos} > 0`),
    // Puede superar al precio: al recalcular una regla, el precio baja. `precioVigente` lo ignora.
    check('productos_descuento', sql`${t.descuentoCentavos} > 0`),
    check('productos_color', enLista(t.color, COLORES)),
    check('productos_ancho_caja', entre(t.anchoCaja, 8, 55)),
    check(
      'productos_fin_con_descuento',
      sql`${t.descuentoFin} is null or ${t.descuentoCentavos} is not null`,
    ),
    check(
      'productos_publicable',
      sql`not ${t.enCatalogo} or (${t.fotoId} is not null and ${t.precioCentavos} is not null)`,
    ),
    index('productos_categoria_posicion').on(t.categoriaId, t.posicion),
    index('productos_por_marca').on(t.marcaId),
  ],
)
