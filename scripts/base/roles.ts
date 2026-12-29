import type { Client } from 'pg'

export type Claves = { app: string; migrador: string }

/**
 * Crea los dos roles o les cambia la clave, y les da lo mínimo. Lo ejecuta el administrador de la base.
 * Van por SQL porque los roles que crea la consola de Neon reciben permisos de administrador.
 */
export async function prepararRoles(admin: Client, claves: Claves) {
  for (const [rol, clave] of [
    ['mero_app', claves.app],
    ['mero_migrador', claves.migrador],
  ] as const) {
    const existe = (await admin.query('select 1 from pg_roles where rolname = $1', [rol])).rowCount
    await admin.query(
      `${existe ? 'alter' : 'create'} role ${rol} login password ${admin.escapeLiteral(clave)}`,
    )
  }
}

export async function permitirEnBase(admin: Client) {
  const { rows } = await admin.query<{ base: string }>('select current_database() as base')
  const base = admin.escapeIdentifier(rows[0]!.base)
  await admin.query(`
    revoke create on schema public from public;
    grant connect on database ${base} to mero_app;
    grant connect, create on database ${base} to mero_migrador;
    grant usage, create on schema public to mero_migrador;
  `)
}
