import type { Puesto } from './negocio'
import type { Color } from './valores'

/** `fin` es un instante en ISO 8601. `null`: sin fecha de fin. */
export type Descuento = { centavos: number; fin: string | null }

export type FotoPublica = {
  grande: string
  chica: string
  ancho: number
  alto: number
  credito: { texto: string; url: string | null } | null
}

export type ProductoPublico = {
  id: string
  nombre: string
  descripcion: string
  marcaId: string | null
  /** Abierto a propósito: la página debe aceptar una categoría que no conoce. */
  categoriaId: string
  /** Antes del descuento. */
  precioCentavos: number
  descuento: Descuento | null
  color: Color
  anchoCaja: number
  /** Hoy siempre una. La primera es la principal. */
  fotos: FotoPublica[]
  puesto: Puesto | null
}

/** Lo único sobre productos que recibe el navegador de quien visita la página. */
export type CatalogoPublico = {
  /** Hora del servidor. */
  generadoEn: string
  categorias: { id: string; nombre: string; nombreCorto: string; frase: string }[]
  marcas: { id: string; nombre: string }[]
  productos: ProductoPublico[]
}
