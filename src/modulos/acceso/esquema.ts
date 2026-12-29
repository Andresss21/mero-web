import {
  bigint,
  boolean,
  foreignKey,
  index,
  inet,
  integer,
  jsonb,
  pgTable,
  text,
  uuid,
} from 'drizzle-orm/pg-core'
import { instante, uuidv7 } from '@/infraestructura/columnas'

// Tablas de Better Auth. Los nombres de las propiedades los impone la librería.
export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').notNull().default(false),
  image: text('image'),
  role: text('role'),
  banned: boolean('banned').default(false),
  banReason: text('ban_reason'),
  banExpires: instante('ban_expires'),
  twoFactorEnabled: boolean('two_factor_enabled').default(false),
  createdAt: instante('created_at').notNull().defaultNow(),
  updatedAt: instante('updated_at').notNull().defaultNow(),
})

const deUsuario = () =>
  text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' })

export const session = pgTable(
  'session',
  {
    id: text('id').primaryKey(),
    token: text('token').notNull().unique(),
    expiresAt: instante('expires_at').notNull(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    impersonatedBy: text('impersonated_by'),
    userId: deUsuario(),
    createdAt: instante('created_at').notNull().defaultNow(),
    updatedAt: instante('updated_at').notNull().defaultNow(),
  },
  (t) => [index('session_por_usuario').on(t.userId)],
)

export const account = pgTable(
  'account',
  {
    id: text('id').primaryKey(),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: instante('access_token_expires_at'),
    refreshTokenExpiresAt: instante('refresh_token_expires_at'),
    scope: text('scope'),
    password: text('password'),
    userId: deUsuario(),
    createdAt: instante('created_at').notNull().defaultNow(),
    updatedAt: instante('updated_at').notNull().defaultNow(),
  },
  (t) => [index('account_por_usuario').on(t.userId)],
)

export const verification = pgTable(
  'verification',
  {
    id: text('id').primaryKey(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: instante('expires_at').notNull(),
    createdAt: instante('created_at').notNull().defaultNow(),
    updatedAt: instante('updated_at').notNull().defaultNow(),
  },
  (t) => [index('verification_por_identificador').on(t.identifier)],
)

export const twoFactor = pgTable(
  'two_factor',
  {
    id: text('id').primaryKey(),
    secret: text('secret').notNull(),
    backupCodes: text('backup_codes').notNull(),
    verified: boolean('verified').default(true),
    failedVerificationCount: integer('failed_verification_count').default(0),
    lockedUntil: instante('locked_until'),
    userId: deUsuario(),
  },
  (t) => [index('two_factor_por_secreto').on(t.secret), index('two_factor_por_usuario').on(t.userId)],
)

export const rateLimit = pgTable('rate_limit', {
  id: text('id').primaryKey(),
  key: text('key').notNull().unique(),
  count: integer('count').notNull(),
  lastRequest: bigint('last_request', { mode: 'number' }).notNull(),
})

/** Solo se agregan filas: la aplicación no tiene permiso para editar ni borrar. */
export const eventosSeguridad = pgTable(
  'eventos_seguridad',
  {
    id: uuid('id').primaryKey().default(uuidv7),
    tipo: text('tipo').notNull(),
    usuarioId: text('usuario_id'),
    ip: inet('ip'),
    detalle: jsonb('detalle').notNull().default({}),
    creadoEn: instante('creado_en').notNull().defaultNow(),
  },
  (t) => [
    foreignKey({
      name: 'eventos_seguridad_usuario',
      columns: [t.usuarioId],
      foreignColumns: [user.id],
    }).onDelete('set null'),
  ],
)
