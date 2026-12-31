import { PATRON_DE_CODIGO } from '@/compartido/funciones/codigo'
import { MAXIMO_POR_PIEZA } from '@/compartido/tipos/negocio'

export type Linea = {
  id: string
  cantidad: number
  /** Un producto retirado ya no viene en el catálogo, y hay que poder nombrarlo. */
  nombre: string
  /** El precio que se vio al agregarlo. */
  precioVistoCentavos: number
}
/** Identifica un mensaje: abrir dos veces el mismo no cuenta doble. */
export type Envio = { id: string; codigo: string; abierto: boolean }
export type Caja = {
  lineas: Linea[]
  /** Último cambio, en milisegundos. */
  cambiada: number
  /** Si las métricas ya saben que se empezó esta caja. */
  contada: boolean
  envio: Envio | null
}

export const VACIA: Caja = { lineas: [], cambiada: 0, contada: false, envio: null }

const DURACION = 30 * 24 * 60 * 60 * 1000

const esObjeto = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null
const esLinea = (x: unknown): x is Linea =>
  esObjeto(x) &&
  typeof x.id === 'string' &&
  typeof x.nombre === 'string' &&
  Number.isInteger(x.cantidad) &&
  (x.cantidad as number) >= 1 &&
  (x.cantidad as number) <= MAXIMO_POR_PIEZA &&
  Number.isInteger(x.precioVistoCentavos)
const esEnvio = (x: unknown): x is Envio =>
  esObjeto(x) &&
  typeof x.id === 'string' &&
  typeof x.codigo === 'string' &&
  PATRON_DE_CODIGO.test(x.codigo) &&
  typeof x.abierto === 'boolean'

/** Lo guardado en el navegador puede ser viejo o estar roto: se conserva solo lo que se entiende. */
export function leerGuardada(texto: string | null, ahora: number): Caja {
  let dato: unknown
  try {
    dato = JSON.parse(texto ?? 'null')
  } catch {
    return VACIA
  }
  if (!esObjeto(dato) || !Array.isArray(dato.lineas) || typeof dato.cambiada !== 'number') return VACIA
  if (ahora - dato.cambiada > DURACION) return VACIA
  const lineas = dato.lineas.filter(esLinea)
  return {
    lineas: lineas.filter((l, i) => lineas.findIndex((x) => x.id === l.id) === i),
    cambiada: dato.cambiada,
    contada: dato.contada === true,
    envio: esEnvio(dato.envio) ? dato.envio : null,
  }
}
