import { sql } from 'drizzle-orm'
import { boolean, check, foreignKey, jsonb, pgTable, smallint, text, unique, uuid } from 'drizzle-orm/pg-core'
import { TIPOS_DE_ACTOR } from '@/compartido/tipos/valores'
import { enLista, instante, uuidv7 } from '@/infraestructura/columnas'
import { user } from '@/modulos/acceso/esquema'

/** Una sola fila. */
export const ajustes = pgTable(
  'ajustes',
  {
    id: smallint('id').primaryKey(),
    inventarioActivo: boolean('inventario_activo').notNull().default(false),
  },
  (t) => [check('ajustes_una_fila', sql`${t.id} = 1`)],
)

/** Solo se agregan filas: la aplicación no tiene permiso para editar ni borrar. */
export const cambios = pgTable(
  'cambios',
  {
    id: uuid('id').primaryKey().default(uuidv7),
    operacion: text('operacion').notNull(),
    /** Versión de la forma de `antes` y `despues`. Deshacer solo acepta la vigente. */
    formato: smallint('formato').notNull().default(1),
    resumen: text('resumen').notNull(),
    antes: jsonb('antes').notNull(),
    despues: jsonb('despues').notNull(),
    actorTipo: text('actor_tipo', { enum: TIPOS_DE_ACTOR }).notNull(),
    usuarioId: text('usuario_id'),
    actorNombre: text('actor_nombre').notNull(),
    revierteId: uuid('revierte_id'),
    creadoEn: instante('creado_en').notNull().defaultNow(),
  },
  (t) => [
    foreignKey({ name: 'cambios_usuario', columns: [t.usuarioId], foreignColumns: [user.id] }).onDelete(
      'set null',
    ),
    foreignKey({ name: 'cambios_revierte', columns: [t.revierteId], foreignColumns: [t.id] }),
    unique('cambios_revierte_unico').on(t.revierteId),
    check('cambios_actor_tipo', enLista(t.actorTipo, TIPOS_DE_ACTOR)),
  ],
)
