import type { Descuento, FotoPublica } from './catalogo'
import type { Permiso } from './permisos'
import type { Color, Terminacion, TipoDeRegla, Via } from './valores'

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

/** La semana en curso y las tres anteriores, de lunes a domingo en hora de El Salvador. */
export type Metricas = {
  /** Cuatro, de la más vieja a la actual. `inicio` es el lunes: `2026-12-28`. */
  semanas: { inicio: string; mensajes: number }[]
  /** De la más usada a la menos. Solo las que tienen mensajes. */
  vias: { via: Via; mensajes: number }[]
  /** `porcentaje` es `null` si nadie empezó una caja. */
  cajas: { iniciadas: number; terminadas: number; porcentaje: number | null }
  noEncuentran: { termino: string; veces: number }[]
  /** `id` es `null` si el producto ya no existe. */
  masPedidos: { id: string | null; nombre: string; unidades: number }[]
  /** En catálogo y sin una sola consulta. */
  sinConsultas: { id: string; nombre: string }[]
  presupuesto: { usos: { uso: string; pedidos: number }[]; montoMasFrecuente: number | null }
  ultimos: {
    codigo: string
    via: Via
    creadaEn: string
    totalCentavos: number | null
    productos: { nombre: string; cantidad: number }[]
    busca: string | null
    uso: string | null
    montoCentavos: number | null
    categoriaId: string | null
    termino: string | null
  }[]
}
