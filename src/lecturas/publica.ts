import 'server-only'
import { asc, eq, inArray } from 'drizzle-orm'
import { cacheLife, cacheTag } from 'next/cache'
import { precioVigente, proximoVencimiento } from '@/compartido/funciones/precio-vigente'
import type { CatalogoPublico, ProductoPublico } from '@/compartido/tipos/catalogo'
import type { Puesto } from '@/compartido/tipos/negocio'
import { base } from '@/infraestructura/base'
import { ETIQUETA_CATALOGO } from '@/infraestructura/cache'
import { fotoPublica } from '@/modulos/archivos'
import { categorias } from '@/modulos/catalogo/esquema'
import { catalogoPublico } from './esquema'

type Fila = typeof catalogoPublico.$inferSelect
const DIA = 24 * 60 * 60

/** Todo lo que la página sabe de los productos. Se guarda hasta que algo cambie o venza un descuento. */
export async function obtenerCatalogo(): Promise<CatalogoPublico> {
  'use cache'
  cacheTag(ETIQUETA_CATALOGO)
  const ahora = Date.now()
  const [filas, listaDeCategorias] = await Promise.all([
    base
      .select()
      .from(catalogoPublico)
      .orderBy(asc(catalogoPublico.categoriaId), asc(catalogoPublico.posicion), asc(catalogoPublico.id)),
    base
      .select({
        id: categorias.id,
        nombre: categorias.nombre,
        nombreCorto: categorias.nombreCorto,
        frase: categorias.frase,
      })
      .from(categorias)
      .where(eq(categorias.activa, true))
      .orderBy(asc(categorias.orden)),
  ])
  const productos = filas.map((f) => aPublico(f, ahora))
  cacheLife(duracion(proximoVencimiento(productos, ahora), ahora))

  const marcas = new Map(
    filas.flatMap((f) => (f.marcaId && f.marcaNombre ? [[f.marcaId, f.marcaNombre]] : [])),
  )
  return {
    generadoEn: new Date(ahora).toISOString(),
    categorias: listaDeCategorias,
    marcas: [...marcas]
      .map(([id, nombre]) => ({ id, nombre }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')),
    productos,
  }
}

const descuentoDe = (f: Pick<Fila, 'descuentoCentavos' | 'descuentoFin'>) =>
  f.descuentoCentavos === null
    ? null
    : { centavos: f.descuentoCentavos, fin: f.descuentoFin?.toISOString() ?? null }

/** Campo por campo, sin copiar la fila: así una columna nueva no se publica por descuido. */
function aPublico(f: Fila, ahora: number): ProductoPublico {
  // La base no permite publicar sin precio.
  const precioCentavos = f.precioCentavos!
  const descuento = descuentoDe(f)
  return {
    id: f.id,
    nombre: f.nombre,
    descripcion: f.descripcion,
    marcaId: f.marcaId,
    categoriaId: f.categoriaId,
    precioCentavos,
    descuento: precioVigente(precioCentavos, descuento, ahora).descuentoCentavos === null ? null : descuento,
    color: f.color,
    anchoCaja: f.anchoCaja,
    fotos: [fotoPublica(f)],
    puesto: f.puesto as Puesto | null,
  }
}

/** Si un descuento vence antes de un día, la página se vuelve a generar entonces. */
export function duracion(vence: number | null, ahora: number) {
  const faltan = vence === null ? Infinity : Math.ceil((vence - ahora) / 1000)
  if (faltan >= DIA) return { stale: 300, revalidate: DIA, expire: 30 * DIA }
  // Next.js no deja lista una página que expira en menos de cinco minutos.
  const revalidate = Math.max(faltan, 300)
  return { stale: 300, revalidate, expire: revalidate + 300 }
}

/** Nombre y precio de este momento, sin caché. Lo que no está en catálogo no aparece. */
export async function preciosDeAhora(ids: string[]) {
  const filas = await base
    .select({
      id: catalogoPublico.id,
      nombre: catalogoPublico.nombre,
      precioCentavos: catalogoPublico.precioCentavos,
      descuentoCentavos: catalogoPublico.descuentoCentavos,
      descuentoFin: catalogoPublico.descuentoFin,
    })
    .from(catalogoPublico)
    .where(inArray(catalogoPublico.id, ids))
  const ahora = Date.now()
  return new Map(
    filas.map((f) => [
      f.id,
      { nombre: f.nombre, centavos: precioVigente(f.precioCentavos!, descuentoDe(f), ahora).finalCentavos },
    ]),
  )
}
