import { sql } from 'drizzle-orm'
import { check, integer, pgTable, text, unique, uuid } from 'drizzle-orm/pg-core'
import { ALMACENES } from '@/compartido/tipos/valores'
import { enLista, instante, uuidv7 } from '@/infraestructura/columnas'

export const fotos = pgTable(
  'fotos',
  {
    id: uuid('id').primaryKey().default(uuidv7),
    almacen: text('almacen', { enum: ALMACENES }).notNull(),
    // Rutas, no direcciones: cambiar de almacén no obliga a editar filas.
    rutaGrande: text('ruta_grande').notNull(),
    rutaChica: text('ruta_chica').notNull(),
    ancho: integer('ancho').notNull(),
    alto: integer('alto').notNull(),
    credito: text('credito'),
    creditoUrl: text('credito_url'),
    /** Desde cuándo no la usa ningún producto. NULL: en uso. */
    libreDesde: instante('libre_desde'),
  },
  (t) => [
    unique('fotos_ruta_grande_unica').on(t.rutaGrande),
    unique('fotos_ruta_chica_unica').on(t.rutaChica),
    check('fotos_almacen', enLista(t.almacen, ALMACENES)),
    check('fotos_ancho', sql`${t.ancho} > 0`),
    check('fotos_alto', sql`${t.alto} > 0`),
  ],
)
