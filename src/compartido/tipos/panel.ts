import type { Descuento, FotoPublica } from './catalogo'
import type { Permiso } from './permisos'
import type { Color, Terminacion, TipoDeRegla } from './valores'

// Datos privados. La página no puede importar este archivo.

export type Regla = {
  id: string
  version: number
  nombre: string
  tipo: TipoDeRegla
  /** Centésimas de punto si es porcentaje (30 % es 3000); centavos si es monto. */
  valor: number
  valorPorProducto: boolean
  incluyeEnvio: boolean
  terminacion: Terminacion
}

export type ProductoDelPanel = {
  id: string
  version: number
  nombre: string
  marcaId: string | null
  descripcion: string
  categoriaId: string
  foto: (FotoPublica & { id: string }) | null
  precioCentavos: number | null
  descuento: Descuento | null
  color: Color
  anchoCaja: number
  enCatalogo: boolean
  posicion: number
  unidades: number | null
  /** `null` sin el permiso `costos:leer`. */
  interno: {
    costoCentavos: number | null
    envioCentavos: number | null
    reglaId: string | null
    valorPropio: number | null
  } | null
}

export type Marca = { id: string; nombre: string; activa: boolean; version: number }

export type DatosPanel = {
  productos: ProductoDelPanel[]
  marcas: (Marca & { productos: number })[]
  categorias: {
    id: string
    nombre: string
    nombreCorto: string
    frase: string
    anchoCajaInicial: number
    activa: boolean
  }[]
  /** Vacío sin el permiso `costos:leer`. */
  reglas: Regla[]
  /** Cinco puestos. */
  portada: (string | null)[]
  inventarioActivo: boolean
  permisos: Permiso[]
}
