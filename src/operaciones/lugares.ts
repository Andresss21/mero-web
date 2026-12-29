import 'server-only'
import { isDeepStrictEqual } from 'node:util'
import { z } from 'zod'
import { ErrorDeNegocio } from '@/infraestructura/errores'
import { productosCompletos } from '@/lecturas/productos'
import type { Actor } from '@/modulos/acceso'
import { ordenDeCategoria } from '@/modulos/catalogo'
import { leerPortada } from '@/modulos/portada'
import { comprobarPublicables, comprobarVersiones, cuantos, listaDe, sinRepetir, visto } from './comprobar'
import { escribir } from './escribir'

export const entradaRotar = listaDe(visto.extend({ enCatalogo: z.boolean() })).min(1)

/** Saca y pone varios a la vez. Un solo error cancela la rotación completa. */
export const rotarProductos = (actor: Actor, pedidos: z.output<typeof entradaRotar>) =>
  escribir(actor, 'rotarProductos', async (tx) => {
    const antes = {
      productos: await productosCompletos(
        tx,
        pedidos.map((p) => p.id),
      ),
      portada: await leerPortada(tx),
    }
    comprobarVersiones('producto', antes.productos, pedidos)
    const pedido = new Map(pedidos.map((p) => [p.id, p.enCatalogo]))
    const productos = antes.productos.map((p) => ({ ...p, enCatalogo: pedido.get(p.id)! }))
    comprobarPublicables(productos)
    const portada = antes.portada.map((id) => (id && pedido.get(id) === false ? null : id))
    const movidos = productos.filter((p, i) => p.enCatalogo !== antes.productos[i]!.enCatalogo)
    const entraron = movidos.filter((p) => p.enCatalogo).length
    const salieron = movidos.length - entraron
    return {
      antes,
      despues: { productos, portada },
      resumen: `Rotación: ${cuantos(entraron, 'entró', 'entraron')}, ${cuantos(salieron, 'salió', 'salieron')}`,
      responder: () => ({
        salieron,
        entraron,
        puestosLibres: portada.flatMap((id, i) => (id === null && antes.portada[i] ? [i + 1] : [])),
      }),
    }
  })

const ids = z.array(z.uuid()).max(500)
export const entradaOrdenar = z
  .strictObject({ categoriaId: z.string(), antes: ids, despues: ids })
  .refine((o) => isDeepStrictEqual([...o.antes].sort(), [...o.despues].sort()) && sinRepetir(o.despues), {
    path: ['despues'],
    error: 'Debe tener los mismos productos.',
  })

/** `antes` y `despues`: los que están en catálogo. Los demás conservan su lugar entre ellos. */
export const ordenarCategoria = (actor: Actor, o: z.output<typeof entradaOrdenar>) =>
  escribir(actor, 'ordenarCategoria', async (tx) => {
    const actual = await ordenDeCategoria(tx, o.categoriaId)
    const visibles = actual.filter((p) => p.enCatalogo).map((p) => p.id)
    if (!isDeepStrictEqual(visibles, o.antes))
      throw new ErrorDeNegocio('CONFLICTO', 'Otra persona cambió esta categoría.')
    const siguientes = o.despues.values()
    const orden = actual.map((p) => (p.enCatalogo ? siguientes.next().value! : p.id))
    return {
      antes: { orden: { [o.categoriaId]: actual.map((p) => p.id) } },
      despues: { orden: { [o.categoriaId]: orden } },
      resumen: 'Se guardó el orden',
      responder: () => ({ orden: o.despues }),
    }
  })

const cinco = z.array(z.uuid().nullable()).length(5).refine(sinRepetir, 'Un producto ocupa dos puestos.')
export const entradaPortada = z.strictObject({ antes: cinco, despues: cinco })

export const guardarPortada = (actor: Actor, p: z.output<typeof entradaPortada>) =>
  escribir(actor, 'guardarPortada', async (tx) => {
    const antes = await leerPortada(tx)
    if (!isDeepStrictEqual(antes, p.antes))
      throw new ErrorDeNegocio('CONFLICTO', 'Otra persona cambió los destacados.')
    return {
      antes: { portada: antes },
      despues: { portada: p.despues },
      resumen: 'Se guardaron los destacados',
      responder: () => ({ portada: p.despues }),
    }
  })
