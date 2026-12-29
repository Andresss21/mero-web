import 'server-only'
import { count, eq, inArray } from 'drizzle-orm'
import { claveDeMarca } from '@/compartido/funciones/texto'
import type { Marca } from '@/compartido/tipos/panel'
import type { Tx } from '@/infraestructura/base'
import { loNuevo } from '@/infraestructura/columnas'
import { marcas, productos } from './esquema'

const columnas = { id: marcas.id, nombre: marcas.nombre, activa: marcas.activa, version: marcas.version }

export const marcasPorId = (tx: Tx, ids: string[]): Promise<Marca[]> =>
  tx.select(columnas).from(marcas).where(inArray(marcas.id, ids))

/** Las que ya existen, aunque estén escritas de otra forma. */
export const marcasPorNombre = (tx: Tx, nombres: string[]): Promise<Marca[]> =>
  tx
    .select(columnas)
    .from(marcas)
    .where(inArray(marcas.clave, nombres.map(claveDeMarca)))

export async function guardarMarcas(tx: Tx, filas: Marca[]) {
  await tx
    .insert(marcas)
    .values(filas.map((m) => ({ ...m, clave: claveDeMarca(m.nombre) })))
    .onConflictDoUpdate({ target: marcas.id, set: loNuevo('nombre', 'clave', 'activa', 'version') })
}

export async function borrarMarcas(tx: Tx, ids: string[]) {
  await tx.delete(marcas).where(inArray(marcas.id, ids))
}

export const productosDeMarca = async (tx: Tx, id: string) =>
  (await tx.select({ total: count() }).from(productos).where(eq(productos.marcaId, id)))[0]!.total
