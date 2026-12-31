import { calcularPrecio } from '@/calculo/calcular-precio'
import { fechaLocal } from '@/compartido/funciones/fechas'
import type { Puesto } from '@/compartido/tipos/negocio'
import type { DatosPanel, ProductoDelPanel } from '@/compartido/tipos/panel'
import type { Color } from '@/compartido/tipos/valores'
import type { guardarProducto } from '@/entradas/panel/productos'
import { igual } from '../estado/combinar'
import { leerImporte } from '../estado/leer-importe'
import type { Foto } from '../foto/campo-foto'
import { buscarMarca } from '../negocio/marca'

/** Lo que se escribe en la ficha. Los importes son texto: `leerImporte` los convierte. */
export type BorradorDeProducto = {
  version?: number
  nombre: string
  marca: string
  descripcion: string
  categoriaId: string
  /** Una sin `id` todavía no se sube. */
  foto: Foto | null
  color: Color
  anchoCaja: number
  enCatalogo: boolean
  puesto: Puesto | null
  unidades: string
  costo: string
  envio: string
  /** Vacía: el precio se escribe en `directo`. */
  reglaId: string
  valorPropio: string
  directo: string
  descuento: string
  /** `AAAA-MM-DDTHH:mm` en hora de El Salvador, o vacía. */
  fin: string
}
/** Lo que recibe cada paso. */
export type Paso = {
  b: BorradorDeProducto
  cambiar: (campos: Partial<BorradorDeProducto>) => void
  error: (campo: string) => string | undefined
}

type Envio = Parameters<typeof guardarProducto>[0]

const texto = (centesimas: number | null | undefined) =>
  centesimas === null || centesimas === undefined ? '' : (centesimas / 100).toFixed(2)

export function borradorDe(p: ProductoDelPanel | null, { marcas, portada }: DatosPanel): BorradorDeProducto {
  if (!p)
    return {
      nombre: '',
      marca: '',
      descripcion: '',
      categoriaId: '',
      foto: null,
      color: 'azul',
      anchoCaja: 30,
      enCatalogo: true,
      puesto: null,
      unidades: '',
      costo: '',
      envio: '',
      reglaId: '',
      valorPropio: '',
      directo: '',
      descuento: '',
      fin: '',
    }
  return {
    version: p.version,
    nombre: p.nombre,
    marca: marcas.find((m) => m.id === p.marcaId)?.nombre ?? '',
    descripcion: p.descripcion,
    categoriaId: p.categoriaId,
    foto: p.foto,
    color: p.color,
    anchoCaja: p.anchoCaja,
    enCatalogo: p.enCatalogo,
    puesto: (portada.indexOf(p.id) + 1 || null) as Puesto | null,
    unidades: p.unidades === null ? '' : String(p.unidades),
    costo: texto(p.interno?.costoCentavos),
    envio: texto(p.interno?.envioCentavos),
    reglaId: p.interno?.reglaId ?? '',
    valorPropio: texto(p.interno?.valorPropio),
    directo: texto(p.precioCentavos),
    descuento: texto(p.descuento?.centavos),
    fin: p.descuento?.fin ? fechaLocal(p.descuento.fin) : '',
  }
}

/** Cero o vacío es lo mismo: todavía no hay importe. */
const importe = (escrito: string) => leerImporte(escrito) || null

export function precioDe(b: BorradorDeProducto, reglas: DatosPanel['reglas']) {
  const regla = reglas.find((r) => r.id === b.reglaId)
  const costoCentavos = importe(b.costo)
  const envioCentavos = b.envio.trim() ? leerImporte(b.envio) : null
  const valorPropio = regla?.valorPorProducto && b.valorPropio.trim() ? leerImporte(b.valorPropio) : null
  return {
    regla,
    costoCentavos,
    envioCentavos,
    valorPropio,
    /** Lo que cuesta traerlo, o `null` si falta el precio de proveedor. */
    costoTotal: costoCentavos && costoCentavos + (envioCentavos ?? 0),
    precioCentavos: regla
      ? calcularPrecio(costoCentavos, envioCentavos, regla, valorPropio)
      : importe(b.directo),
    descuentoCentavos: importe(b.descuento),
  }
}

/** Si algún importe o las unidades no se entienden. Solo mira lo que está a la vista. */
export function hayNumerosMalEscritos(b: BorradorDeProducto, { reglas, inventarioActivo }: DatosPanel) {
  const { regla } = precioDe(b, reglas)
  const importes = [
    b.costo,
    b.envio,
    b.descuento,
    regla ? '' : b.directo,
    regla?.valorPorProducto ? b.valorPropio : '',
  ]
  return (
    importes.some((x) => x.trim() && leerImporte(x) === null) ||
    (inventarioActivo && !/^\d*$/.test(b.unidades.trim()))
  )
}

const DE_PRECIO = ['costo', 'envio', 'reglaId', 'valorPropio', 'directo'] as const

/** Lo que recibe el servidor. Una foto sin subir va en `null`: quien guarda la sube antes. Precio, descuento, puesto y unidades solo viajan si cambiaron. */
export function armarEnvio(
  id: string,
  b: BorradorDeProducto,
  base: BorradorDeProducto,
  datos: DatosPanel,
): Envio {
  const cambio = (...campos: (keyof BorradorDeProducto)[]) => campos.some((c) => !igual(b[c], base[c]))
  const { regla, precioCentavos, costoCentavos, envioCentavos, valorPropio, descuentoCentavos } = precioDe(
    b,
    datos.reglas,
  )
  const marca = buscarMarca(b.marca, datos.marcas)
  const costos = { costoCentavos, envioCentavos }
  return {
    id,
    ...(b.version && { version: b.version }),
    nombre: b.nombre,
    marca: marca ? { id: marca.id } : b.marca.trim() ? { nueva: b.marca } : null,
    descripcion: b.descripcion,
    categoriaId: b.categoriaId,
    fotoId: b.foto?.id ?? null,
    color: b.color,
    anchoCaja: b.anchoCaja,
    enCatalogo: b.enCatalogo,
    ...(cambio('puesto') && {
      puesto: b.puesto,
      ocupanteVisto: b.puesto && (datos.portada[b.puesto - 1] ?? null),
    }),
    ...(datos.inventarioActivo &&
      cambio('unidades') && { unidades: b.unidades.trim() ? Number(b.unidades) : null }),
    ...(cambio(...DE_PRECIO) && {
      precio: regla
        ? { modo: 'regla', ...costos, reglaId: regla.id, valorPropio, precioVistoCentavos: precioCentavos }
        : { modo: 'directo', ...costos, precioCentavos },
    }),
    ...(cambio('descuento', 'fin') && {
      descuento: descuentoCentavos ? { centavos: descuentoCentavos, fin: b.fin || null } : null,
    }),
  }
}

/** Qué cambió otra persona, una frase por campo. */
export function describirCambios(datos: DatosPanel) {
  const nombre = (lista: { id: string; nombre: string }[], id: string) =>
    lista.find((x) => x.id === id)?.nombre ?? ''
  const vacio = (x: string) => x || 'vacío'
  const CAMPOS: [keyof BorradorDeProducto, string, ((b: BorradorDeProducto) => string)?][] = [
    ['nombre', 'El nombre', (b) => b.nombre],
    ['marca', 'La marca', (b) => b.marca],
    ['categoriaId', 'La categoría', (b) => nombre(datos.categorias, b.categoriaId)],
    ['descripcion', 'La descripción'],
    ['foto', 'La foto'],
    ['color', 'El color de fondo'],
    ['anchoCaja', 'El tamaño en la caja'],
    ['enCatalogo', 'El lugar', (b) => (b.enCatalogo ? 'en catálogo' : 'fuera del catálogo')],
    ['puesto', 'El puesto en la portada', (b) => String(b.puesto ?? 'ninguno')],
    ...(datos.inventarioActivo
      ? ([['unidades', 'Las unidades', (b) => b.unidades]] satisfies [
          keyof BorradorDeProducto,
          string,
          (b: BorradorDeProducto) => string,
        ][])
      : []),
    ['costo', 'El precio de proveedor', (b) => b.costo && `$${b.costo}`],
    ['envio', 'El envío', (b) => b.envio && `$${b.envio}`],
    ['reglaId', 'La regla', (b) => nombre(datos.reglas, b.reglaId) || 'precio directo'],
    ['valorPropio', 'El aumento propio', (b) => b.valorPropio],
    ['directo', 'El precio', (b) => b.directo && `$${b.directo}`],
    ['descuento', 'El descuento', (b) => b.descuento && `$${b.descuento}`],
    ['fin', 'La fecha de fin del descuento'],
  ]
  return (antes: BorradorDeProducto, despues: BorradorDeProducto) =>
    CAMPOS.filter(([campo]) => !igual(antes[campo], despues[campo])).map(([, que, ver]) =>
      ver ? `${que}: antes ${vacio(ver(antes))}, ahora ${vacio(ver(despues))}.` : `${que} cambió.`,
    )
}
