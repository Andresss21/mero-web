import { eq, sql } from 'drizzle-orm'
import { pgView } from 'drizzle-orm/pg-core'
import { fotos } from '@/modulos/archivos/esquema'
import { marcas, productos } from '@/modulos/catalogo/esquema'
import { destacados } from '@/modulos/portada/esquema'

/** Lo único que la página lee de los productos. Agregar aquí una columna la hace pública. */
export const catalogoPublico = pgView('catalogo_publico').as((q) =>
  q
    .select({
      id: productos.id,
      nombre: productos.nombre,
      marcaId: productos.marcaId,
      // Con alias: la vista no admite dos columnas `nombre`.
      marcaNombre: sql<string | null>`${marcas.nombre}`.as('marca_nombre'),
      descripcion: productos.descripcion,
      categoriaId: productos.categoriaId,
      precioCentavos: productos.precioCentavos,
      descuentoCentavos: productos.descuentoCentavos,
      descuentoFin: productos.descuentoFin,
      color: productos.color,
      anchoCaja: productos.anchoCaja,
      posicion: productos.posicion,
      almacen: fotos.almacen,
      rutaGrande: fotos.rutaGrande,
      rutaChica: fotos.rutaChica,
      ancho: fotos.ancho,
      alto: fotos.alto,
      credito: fotos.credito,
      creditoUrl: fotos.creditoUrl,
      puesto: destacados.puesto,
    })
    .from(productos)
    .innerJoin(fotos, eq(fotos.id, productos.fotoId))
    .leftJoin(marcas, eq(marcas.id, productos.marcaId))
    .leftJoin(destacados, eq(destacados.productoId, productos.id))
    .where(eq(productos.enCatalogo, true)),
)
