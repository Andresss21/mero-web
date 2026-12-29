import { sql } from 'drizzle-orm'
import { check, foreignKey, integer, pgTable, uuid } from 'drizzle-orm/pg-core'
import { productos } from '@/modulos/catalogo/esquema'

/** Privada. Sin fila: unidades sin anotar, que no es lo mismo que cero. */
export const existencias = pgTable(
  'existencias',
  {
    productoId: uuid('producto_id').primaryKey(),
    unidades: integer('unidades').notNull(),
  },
  (t) => [
    foreignKey({
      name: 'existencias_producto',
      columns: [t.productoId],
      foreignColumns: [productos.id],
    }).onDelete('cascade'),
    check('existencias_unidades', sql`${t.unidades} >= 0`),
  ],
)
