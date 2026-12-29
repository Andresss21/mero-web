import { sql } from 'drizzle-orm'
import { boolean, check, foreignKey, index, integer, pgTable, text, uuid } from 'drizzle-orm/pg-core'
import { TERMINACIONES, TIPOS_DE_REGLA } from '@/compartido/tipos/valores'
import { enLista, instante, textoLleno } from '@/infraestructura/columnas'
import { productos } from '@/modulos/catalogo/esquema'

export const reglasPrecio = pgTable(
  'reglas_precio',
  {
    id: uuid('id').primaryKey(),
    nombre: text('nombre').notNull(),
    tipo: text('tipo', { enum: TIPOS_DE_REGLA }).notNull(),
    /** Centésimas de punto si es porcentaje (30 % es 3000); centavos si es monto. */
    valor: integer('valor').notNull(),
    valorPorProducto: boolean('valor_por_producto').notNull(),
    incluyeEnvio: boolean('incluye_envio').notNull(),
    terminacion: text('terminacion', { enum: TERMINACIONES }).notNull(),
    version: integer('version').notNull().default(1),
    creadaEn: instante('creada_en').notNull().defaultNow(),
  },
  (t) => [
    check('reglas_precio_nombre', textoLleno(t.nombre, 60)),
    check('reglas_precio_tipo', enLista(t.tipo, TIPOS_DE_REGLA)),
    check('reglas_precio_valor', sql`${t.valor} >= 0`),
    check('reglas_precio_terminacion', enLista(t.terminacion, TERMINACIONES)),
  ],
)

/** Privada. Una fila por producto. */
export const productoCostos = pgTable(
  'producto_costos',
  {
    productoId: uuid('producto_id').primaryKey(),
    costoCentavos: integer('costo_centavos'),
    envioCentavos: integer('envio_centavos'),
    reglaId: uuid('regla_id'),
    valorPropio: integer('valor_propio'),
  },
  (t) => [
    foreignKey({
      name: 'producto_costos_producto',
      columns: [t.productoId],
      foreignColumns: [productos.id],
    }).onDelete('cascade'),
    foreignKey({
      name: 'producto_costos_regla',
      columns: [t.reglaId],
      foreignColumns: [reglasPrecio.id],
    }).onDelete('restrict'),
    check('producto_costos_costo', sql`${t.costoCentavos} > 0`),
    check('producto_costos_envio', sql`${t.envioCentavos} >= 0`),
    check('producto_costos_valor_propio', sql`${t.valorPropio} >= 0`),
    check('producto_costos_valor_con_regla', sql`${t.reglaId} is not null or ${t.valorPropio} is null`),
    index('producto_costos_por_regla').on(t.reglaId),
  ],
)
