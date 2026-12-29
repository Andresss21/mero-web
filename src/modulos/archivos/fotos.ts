import 'server-only'
import { and, eq, inArray, like, sql } from 'drizzle-orm'
import { AMBIENTE, borrarArchivos, guardarArchivo } from '@/infraestructura/almacen'
import { base, type Tx } from '@/infraestructura/base'
import { registrarError } from '@/infraestructura/registro'
import { fotoPublica } from './direcciones'
import { fotos } from './esquema'

/** Una foto libre se borra a los siete días. */
export async function marcarUso(tx: Tx, enUso: string[], libres: string[]) {
  if (enUso.length) await tx.update(fotos).set({ libreDesde: null }).where(inArray(fotos.id, enUso))
  if (libres.length)
    await tx
      .update(fotos)
      .set({ libreDesde: sql`now()` })
      .where(inArray(fotos.id, libres))
}

/** Nace libre: pasa a estar en uso cuando un producto la guarda. */
export async function guardarFoto(original: Buffer) {
  // Aquí y no arriba: la página usa este módulo para las direcciones y no necesita cargar sharp.
  const { procesar } = await import('./procesar')
  const { grande, chica, ancho, alto } = await procesar(original)
  const id = crypto.randomUUID()
  const [rutaGrande, rutaChica] = [1200, 640].map((lado) => `${AMBIENTE}/fotos/${id}-${lado}.webp`) as [
    string,
    string,
  ]
  try {
    await Promise.all([guardarArchivo(rutaGrande, grande), guardarArchivo(rutaChica, chica)])
    const [fila] = await base
      .insert(fotos)
      .values({ id, almacen: 'blob', rutaGrande, rutaChica, ancho, alto, libreDesde: sql`now()` })
      .returning()
    return { id, ...fotoPublica(fila!) }
  } catch (error) {
    await borrarArchivos([rutaGrande, rutaChica]).catch((e) => registrarError('borrar foto a medias', e))
    throw error
  }
}

/**
 * Borra las que llevan más de siete días libres. Primero la fila: si la foto volvió a usarse, la base
 * lo impide y los archivos se conservan.
 */
export async function limpiarFotos() {
  const borradas = await base
    .delete(fotos)
    .where(
      and(
        sql`${fotos.libreDesde} < now() - interval '7 days'`,
        eq(fotos.almacen, 'blob'),
        // Local y las versiones de prueba comparten base, pero no archivos.
        like(fotos.rutaGrande, `${AMBIENTE}/%`),
      ),
    )
    .returning({ grande: fotos.rutaGrande, chica: fotos.rutaChica })
  if (borradas.length) await borrarArchivos(borradas.flatMap((f) => [f.grande, f.chica]))
}
