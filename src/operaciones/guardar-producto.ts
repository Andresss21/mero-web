import 'server-only'
import { z } from 'zod'
import { LARGO } from '@/compartido/tipos/negocio'
import { instanteDesdeElSalvador } from '@/compartido/funciones/fechas'
import type { Descuento } from '@/compartido/tipos/catalogo'
import { PUESTOS } from '@/compartido/tipos/negocio'
import { COLORES } from '@/compartido/tipos/valores'
import type { Tx } from '@/infraestructura/base'
import { ErrorDeNegocio } from '@/infraestructura/errores'
import { productosDelPanel } from '@/lecturas/panel'
import { productosCompletos, type ProductoCompleto } from '@/lecturas/productos'
import type { Actor } from '@/modulos/acceso'
import { guardarMarcas, marcasPorNombre, ordenDeCategoria, primeraPosicion } from '@/modulos/catalogo'
import { leerPortada, type Portada } from '@/modulos/portada'
import { reglasPorId } from '@/modulos/precios'
import { centavos, comprobarPublicables, comprobarVersiones, precio } from './comprobar'
import { escribir } from './escribir'
import type { Estado } from './estado'
import { marcaNueva, nombreDeMarca } from './marcas'
import { conRegla } from './precio-de-regla'

const costos = { costoCentavos: precio.nullable(), envioCentavos: centavos.nullable() }

/** `AAAA-MM-DDTHH:mm` en hora de El Salvador, aún por llegar → instante en ISO. */
export const fechaDeFin = z.string().transform((local, ctx) => {
  const instante = instanteDesdeElSalvador(local)
  if (instante && instante.getTime() > Date.now()) return instante.toISOString()
  ctx.addIssue({ code: 'custom', message: instante ? 'La fecha ya pasó.' : 'La fecha no es válida.' })
  return z.NEVER
})

export const entradaGuardarProducto = z
  .strictObject({
    id: z.uuid(),
    /** Solo al editar. */
    version: z.int().positive().optional(),
    nombre: z
      .string()
      .trim()
      .min(1, 'Falta el nombre.')
      .max(LARGO.producto, `Admite hasta ${LARGO.producto} caracteres.`),
    marca: z.union([z.strictObject({ id: z.uuid() }), z.strictObject({ nueva: nombreDeMarca })]).nullable(),
    descripcion: z.string().trim().max(LARGO.descripcion, `Admite hasta ${LARGO.descripcion} caracteres.`),
    categoriaId: z.string(),
    fotoId: z.uuid().nullable(),
    color: z.enum(COLORES),
    anchoCaja: z.int().min(8).max(55),
    enCatalogo: z.boolean(),
    // Lo que sigue no se toca si no viene.
    puesto: z.literal(PUESTOS).nullable().optional(),
    /** Quién ocupaba ese puesto en pantalla. */
    ocupanteVisto: z.uuid().nullable().optional(),
    unidades: z.int().min(0).max(1_000_000).nullable().optional(),
    precio: z
      .discriminatedUnion('modo', [
        z.strictObject({
          modo: z.literal('regla'),
          ...costos,
          reglaId: z.uuid(),
          valorPropio: centavos.nullable(),
          precioVistoCentavos: precio.nullable(),
        }),
        z.strictObject({ modo: z.literal('directo'), ...costos, precioCentavos: precio.nullable() }),
      ])
      .optional(),
    descuento: z.strictObject({ centavos: precio, fin: fechaDeFin.nullable() }).nullable().optional(),
  })
  .refine((p) => !p.puesto || p.enCatalogo, { path: ['puesto'], error: 'Debe estar en el catálogo.' })

type Entrada = z.output<typeof entradaGuardarProducto>

const VACIO = {
  precioCentavos: null,
  descuento: null,
  costoCentavos: null,
  envioCentavos: null,
  reglaId: null,
  valorPropio: null,
  unidades: null,
}

/** Crea o edita. Un producto nuevo, o que cambia de categoría, queda de primero en la suya. */
export const guardarProducto = (actor: Actor, d: Entrada) =>
  escribir(actor, 'guardarProducto', async (tx) => {
    const antes = { productos: await productosCompletos(tx, [d.id]), portada: await leerPortada(tx) }
    const previo = antes.productos[0]
    if (d.version !== undefined)
      comprobarVersiones('producto', antes.productos, [{ id: d.id, version: d.version }])
    else if (previo) throw new ErrorDeNegocio('YA_EXISTE', 'Este producto ya se había guardado.')

    const mismaCategoria = previo?.categoriaId === d.categoriaId
    let producto: ProductoCompleto = {
      ...VACIO,
      ...previo,
      id: d.id,
      version: previo?.version ?? 0,
      nombre: d.nombre,
      marcaId: await marcaDe(tx, d.marca),
      descripcion: d.descripcion,
      categoriaId: d.categoriaId,
      fotoId: d.fotoId,
      color: d.color,
      anchoCaja: d.anchoCaja,
      enCatalogo: d.enCatalogo,
      posicion: mismaCategoria ? previo.posicion : await primeraPosicion(tx, d.categoriaId),
      ...(d.unidades !== undefined && { unidades: d.unidades }),
    }
    if (d.precio) producto = await conPrecio(tx, producto, d.precio)
    if (d.descuento !== undefined) producto.descuento = descuentoPara(producto.precioCentavos, d.descuento)
    comprobarPublicables([producto])

    const despues: Estado = {
      productos: [producto],
      portada: enPuesto(antes.portada, d),
    }
    const deshacible: Estado = antes
    if (previo && !mismaCategoria) {
      // Para que, al deshacer, vuelva al lugar que tenía.
      const orden = (await ordenDeCategoria(tx, previo.categoriaId)).map((p) => p.id)
      deshacible.orden = { [previo.categoriaId]: orden }
      despues.orden = { [previo.categoriaId]: orden.filter((id) => id !== d.id) }
    }
    return {
      antes: deshacible,
      despues,
      resumen: previo ? `Se guardó ${d.nombre}` : `Se agregó ${d.nombre}`,
      responder: async () => (await productosDelPanel(tx, actor.permisos, [d.id]))[0]!,
    }
  })

/** Una marca nueva se guarda aparte del cambio: deshacer el producto la conserva. */
async function marcaDe(tx: Tx, marca: Entrada['marca']) {
  if (!marca) return null
  if ('id' in marca) return marca.id
  const [existente] = await marcasPorNombre(tx, [marca.nueva])
  if (existente) return existente.id
  const nueva = { ...marcaNueva(marca.nueva), version: 1 }
  await guardarMarcas(tx, [nueva])
  return nueva.id
}

async function conPrecio(tx: Tx, p: ProductoCompleto, precio: NonNullable<Entrada['precio']>) {
  const { costoCentavos, envioCentavos } = precio
  const base = { ...p, costoCentavos, envioCentavos }
  if (precio.modo === 'directo')
    return { ...base, reglaId: null, valorPropio: null, precioCentavos: precio.precioCentavos }
  const [regla] = await reglasPorId(tx, [precio.reglaId])
  if (!regla) throw new ErrorDeNegocio('CONFLICTO', 'Otra persona eliminó la regla.')
  const calculado = conRegla(base, regla, precio.valorPropio)
  if (calculado.precioCentavos !== precio.precioVistoCentavos)
    throw new ErrorDeNegocio('CONFLICTO', 'Otra persona cambió la regla y el precio ya no es el mismo.')
  return calculado
}

function descuentoPara(precioCentavos: number | null, descuento: Descuento | null) {
  if (descuento && (precioCentavos === null || descuento.centavos >= precioCentavos))
    throw new ErrorDeNegocio('VALIDACION', 'Hay datos por corregir.', {
      descuento: 'Debe ser menor que el precio.',
    })
  return descuento
}

function enPuesto(portada: Portada, d: Entrada): Portada {
  const actual = portada.indexOf(d.id) + 1 || null
  const puesto = d.enCatalogo ? (d.puesto === undefined ? actual : d.puesto) : null
  if (puesto === actual) return portada
  if (puesto && portada[puesto - 1] !== (d.ocupanteVisto ?? null))
    throw new ErrorDeNegocio('CONFLICTO', `Otra persona cambió el puesto ${puesto}.`)
  return portada.map((id, i) => (i + 1 === puesto ? d.id : id === d.id ? null : id))
}
