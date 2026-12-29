import 'server-only'
import { asc, count, eq, inArray } from 'drizzle-orm'
import type { DatosPanel, ProductoDelPanel } from '@/compartido/tipos/panel'
import type { Permiso } from '@/compartido/tipos/permisos'
import { base, type Tx } from '@/infraestructura/base'
import type { Actor } from '@/modulos/acceso'
import { fotoPublica } from '@/modulos/archivos'
import { fotos } from '@/modulos/archivos/esquema'
import { inventarioActivo } from '@/modulos/bitacora'
import { categorias, marcas, productos } from '@/modulos/catalogo/esquema'
import { leerPortada } from '@/modulos/portada'
import { todasLasReglas } from '@/modulos/precios'
import { productosCompletos } from './productos'

export async function productosDelPanel(
  tx: Tx,
  permisos: readonly Permiso[],
  ids?: string[],
): Promise<ProductoDelPanel[]> {
  const completos = await productosCompletos(tx, ids)
  const usadas = completos.flatMap((p) => p.fotoId ?? [])
  const porId = new Map(
    (await tx.select().from(fotos).where(inArray(fotos.id, usadas))).map((f) => [f.id, f]),
  )
  const veCostos = permisos.includes('costos:leer')
  return completos.map(({ fotoId, costoCentavos, envioCentavos, reglaId, valorPropio, ...p }) => {
    const foto = fotoId && porId.get(fotoId)
    return {
      ...p,
      foto: foto ? { id: foto.id, ...fotoPublica(foto) } : null,
      interno: veCostos ? { costoCentavos, envioCentavos, reglaId, valorPropio } : null,
    }
  })
}

/** Todo lo que muestra el dashboard, visto en un mismo instante aunque alguien guarde mientras tanto. */
export const obtenerPanel = ({ permisos }: Actor): Promise<DatosPanel> =>
  base.transaction(
    async (tx) => ({
      productos: await productosDelPanel(tx, permisos),
      marcas: await tx
        .select({
          id: marcas.id,
          nombre: marcas.nombre,
          activa: marcas.activa,
          version: marcas.version,
          productos: count(productos.id),
        })
        .from(marcas)
        .leftJoin(productos, eq(productos.marcaId, marcas.id))
        .groupBy(marcas.id)
        .orderBy(asc(marcas.clave)),
      categorias: await tx
        .select({
          id: categorias.id,
          nombre: categorias.nombre,
          nombreCorto: categorias.nombreCorto,
          frase: categorias.frase,
          anchoCajaInicial: categorias.anchoCajaInicial,
          activa: categorias.activa,
        })
        .from(categorias)
        .orderBy(asc(categorias.orden)),
      reglas: permisos.includes('costos:leer') ? await todasLasReglas(tx) : [],
      portada: await leerPortada(tx),
      inventarioActivo: await inventarioActivo(tx),
      permisos: [...permisos],
    }),
    { isolationLevel: 'repeatable read', accessMode: 'read only' },
  )
