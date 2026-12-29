import { sql, type AnyColumn, type SQL } from 'drizzle-orm'
import { timestamp } from 'drizzle-orm/pg-core'

/** CHECK de una lista cerrada. Los valores van como texto: con parámetros, Drizzle genera `in ($1, $2)`. */
export const enLista = (columna: AnyColumn, valores: readonly string[]): SQL =>
  sql`${columna} in (${sql.raw(valores.map((v) => `'${v.replaceAll("'", "''")}'`).join(', '))})`

export const entre = (columna: AnyColumn, minimo: number, maximo: number): SQL =>
  sql`${columna} between ${sql.raw(String(minimo))} and ${sql.raw(String(maximo))}`

export const largoMaximo = (columna: AnyColumn, maximo: number): SQL =>
  sql`char_length(${columna}) <= ${sql.raw(String(maximo))}`

export const textoLleno = (columna: AnyColumn, maximo: number): SQL =>
  sql`btrim(${columna}) <> '' and ${largoMaximo(columna, maximo)}`

export const instante = (nombre: string) => timestamp(nombre, { withTimezone: true })

/** Postgres 18. Ordena por fecha de creación. */
export const uuidv7 = sql`uuidv7()`

/** Para `onConflictDoUpdate`: cada columna toma el valor que se quiso insertar. */
export const loNuevo = <C extends string>(...columnas: C[]) =>
  Object.fromEntries(
    columnas.map((c) => [c, sql.raw(`excluded.${c.replace(/[A-Z]/g, (l) => `_${l.toLowerCase()}`)}`)]),
  ) as Record<C, SQL>
