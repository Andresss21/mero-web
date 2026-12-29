import 'server-only'
import { z } from 'zod'
import { ErrorDeNegocio } from '@/infraestructura/errores'
import { productosCompletos } from '@/lecturas/productos'
import type { Actor } from '@/modulos/acceso'
import { comprobarVersiones, cuantos, listaDe, precio, visto } from './comprobar'
import { escribir } from './escribir'
import { fechaDeFin } from './guardar-producto'

const productos = listaDe(visto).min(1, 'Hace falta escoger al menos un producto.')

export const entradaDescuento = z.discriminatedUnion('tipo', [
  z.strictObject({
    productos,
    tipo: z.literal('porcentaje'),
    /** Centésimas de punto: 10 % es 1000. */
    valor: z.int().min(1).max(9_999, 'Debe ser menor que 100 %.'),
    termina: fechaDeFin.optional(),
  }),
  z.strictObject({ productos, tipo: z.literal('monto'), valor: precio, termina: fechaDeFin.optional() }),
])

/** Guarda el monto en centavos de cada uno. Omite los que quedarían sin precio. */
export const aplicarDescuento = (actor: Actor, d: z.output<typeof entradaDescuento>) =>
  escribir(actor, 'aplicarDescuento', async (tx) => {
    const antes = await productosCompletos(
      tx,
      d.productos.map((p) => p.id),
    )
    comprobarVersiones('producto', antes, d.productos)
    const omitidos: string[] = []
    const despues = antes.map((p) => {
      const total = p.precioCentavos ?? 0
      const centavos = d.tipo === 'monto' ? d.valor : Math.round((total * d.valor) / 10_000)
      if (centavos > 0 && centavos < total) return { ...p, descuento: { centavos, fin: d.termina ?? null } }
      omitidos.push(p.id)
      return p
    })
    const aplicados = antes.length - omitidos.length
    if (!aplicados)
      throw new ErrorDeNegocio('VALIDACION', 'Ningún producto admite ese descuento.', {
        valor: 'Debe ser menor que el precio.',
      })
    return {
      antes: { productos: antes },
      despues: { productos: despues },
      resumen: `Descuento en ${cuantos(aplicados, 'producto')}`,
      responder: () => ({ aplicados, omitidos }),
    }
  })

export const entradaQuitarDescuento = z.strictObject({ productos })

export const quitarDescuento = (actor: Actor, d: z.output<typeof entradaQuitarDescuento>) =>
  escribir(actor, 'quitarDescuento', async (tx) => {
    const antes = await productosCompletos(
      tx,
      d.productos.map((p) => p.id),
    )
    comprobarVersiones('producto', antes, d.productos)
    const cambiados = antes.filter((p) => p.descuento).length
    return {
      antes: { productos: antes },
      despues: { productos: antes.map((p) => ({ ...p, descuento: null })) },
      resumen: `Se quitó el descuento a ${cuantos(cambiados, 'producto')}`,
      responder: () => ({ cambiados }),
    }
  })
