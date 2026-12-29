import { sql } from 'drizzle-orm'
import {
  check,
  foreignKey,
  index,
  integer,
  pgTable,
  primaryKey,
  smallint,
  text,
  unique,
  uuid,
} from 'drizzle-orm/pg-core'
import { TIPOS_DE_EVENTO, VIAS } from '@/compartido/tipos/valores'
import { enLista, entre, instante, largoMaximo } from '@/infraestructura/columnas'
import { categorias, productos } from '@/modulos/catalogo/esquema'

/** Mensajes que salieron hacia WhatsApp. No guarda nada que identifique a la persona. */
export const consultas = pgTable(
  'consultas',
  {
    id: uuid('id').primaryKey(),
    codigo: text('codigo').notNull(),
    via: text('via', { enum: VIAS }).notNull(),
    totalCentavos: integer('total_centavos'),
    busca: text('busca'),
    uso: text('uso'),
    montoCentavos: integer('monto_centavos'),
    categoriaId: text('categoria_id'),
    termino: text('termino'),
    creadaEn: instante('creada_en').notNull().defaultNow(),
  },
  (t) => [
    foreignKey({
      name: 'consultas_categoria',
      columns: [t.categoriaId],
      foreignColumns: [categorias.id],
    }).onDelete('restrict'),
    unique('consultas_codigo_unico').on(t.codigo),
    check('consultas_codigo', sql`${t.codigo} ~ '^M-[2-9A-HJKMNP-TV-Z]{5}$'`),
    check('consultas_via', enLista(t.via, VIAS)),
    check('consultas_total', sql`${t.totalCentavos} >= 0`),
    check('consultas_busca', largoMaximo(t.busca, 60)),
    check('consultas_uso', largoMaximo(t.uso, 60)),
    check('consultas_monto', sql`${t.montoCentavos} > 0`),
    check('consultas_termino', largoMaximo(t.termino, 60)),
    index('consultas_por_fecha').on(t.creadaEn),
  ],
)

/** Copia de lo que se consultó: no cambia al editar el producto. */
export const consultaProductos = pgTable(
  'consulta_productos',
  {
    consultaId: uuid('consulta_id').notNull(),
    linea: smallint('linea').notNull(),
    productoId: uuid('producto_id'),
    nombre: text('nombre').notNull(),
    precioCentavos: integer('precio_centavos').notNull(),
    cantidad: smallint('cantidad').notNull(),
  },
  (t) => [
    primaryKey({ name: 'consulta_productos_pkey', columns: [t.consultaId, t.linea] }),
    foreignKey({
      name: 'consulta_productos_consulta',
      columns: [t.consultaId],
      foreignColumns: [consultas.id],
    }).onDelete('cascade'),
    foreignKey({
      name: 'consulta_productos_producto',
      columns: [t.productoId],
      foreignColumns: [productos.id],
    }).onDelete('set null'),
    check('consulta_productos_cantidad', entre(t.cantidad, 1, 9)),
    index('consulta_productos_por_producto').on(t.productoId),
  ],
)

export const eventos = pgTable(
  'eventos',
  {
    id: uuid('id').primaryKey(),
    tipo: text('tipo', { enum: TIPOS_DE_EVENTO }).notNull(),
    termino: text('termino'),
    creadoEn: instante('creado_en').notNull().defaultNow(),
  },
  (t) => [
    check('eventos_tipo', enLista(t.tipo, TIPOS_DE_EVENTO)),
    check('eventos_termino', largoMaximo(t.termino, 60)),
    check(
      'eventos_termino_solo_en_busqueda',
      sql`(${t.tipo} = 'busqueda_sin_resultado') = (${t.termino} is not null)`,
    ),
    index('eventos_por_tipo_y_fecha').on(t.tipo, t.creadoEn),
  ],
)
