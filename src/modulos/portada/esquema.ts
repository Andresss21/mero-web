import { sql } from 'drizzle-orm'
import { boolean, check, foreignKey, pgTable, smallint, unique, uuid } from 'drizzle-orm/pg-core'
import { entre } from '@/infraestructura/columnas'
import { productos } from '@/modulos/catalogo/esquema'

/** Siempre cinco filas. `productoId` vacío es un puesto libre. */
export const destacados = pgTable(
  'destacados',
  {
    puesto: smallint('puesto').primaryKey(),
    productoId: uuid('producto_id'),
    /** Siempre verdadera. Con la clave compuesta impide destacar algo que no está en catálogo. */
    enCatalogo: boolean('en_catalogo').notNull().default(true),
  },
  (t) => [
    foreignKey({
      name: 'destacados_producto_en_catalogo',
      columns: [t.productoId, t.enCatalogo],
      foreignColumns: [productos.id, productos.enCatalogo],
    }),
    unique('destacados_producto_unico').on(t.productoId),
    check('destacados_puesto', entre(t.puesto, 1, 5)),
    check('destacados_en_catalogo', sql`${t.enCatalogo}`),
  ],
)
