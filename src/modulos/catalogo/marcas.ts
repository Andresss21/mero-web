import 'server-only'
import { eq } from 'drizzle-orm'
import { claveDeMarca } from '@/compartido/funciones/texto'
import type { Marca } from '@/compartido/tipos/panel'
import type { Tx } from '@/infraestructura/base'
import { marcas } from './esquema'

const columnas = { id: marcas.id, nombre: marcas.nombre, activa: marcas.activa, version: marcas.version }

export const marcaPorId = async (tx: Tx, id: string): Promise<Marca | undefined> =>
  (await tx.select(columnas).from(marcas).where(eq(marcas.id, id)))[0]

/** `version` es la que se vio al editar; la fila queda con la siguiente. */
export async function cambiarMarca(tx: Tx, m: Marca): Promise<Marca> {
  const [fila] = await tx
    .update(marcas)
    .set({ nombre: m.nombre, clave: claveDeMarca(m.nombre), activa: m.activa, version: m.version + 1 })
    .where(eq(marcas.id, m.id))
    .returning(columnas)
  return fila!
}
