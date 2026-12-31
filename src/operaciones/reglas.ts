import 'server-only'
import { z } from 'zod'
import { LARGO } from '@/compartido/tipos/negocio'
import type { Regla } from '@/compartido/tipos/panel'
import { TERMINACIONES, TIPOS_DE_REGLA } from '@/compartido/tipos/valores'
import { ErrorDeNegocio } from '@/infraestructura/errores'
import { productosCompletos } from '@/lecturas/productos'
import type { Actor } from '@/modulos/acceso'
import { productosDeRegla, reglasPorId } from '@/modulos/precios'
import {
  centavos,
  comprobarPublicables,
  comprobarVersiones,
  cuantos,
  listaDe,
  sinRepetir,
  visto,
} from './comprobar'
import { escribir } from './escribir'
import { conRegla } from './precio-de-regla'

export const entradaGuardarRegla = z
  .strictObject({
    id: z.uuid(),
    /** Solo al editar. */
    version: z.int().positive().optional(),
    nombre: z
      .string()
      .trim()
      .min(1, 'Falta el nombre.')
      .max(LARGO.regla, `Admite hasta ${LARGO.regla} caracteres.`),
    tipo: z.enum(TIPOS_DE_REGLA),
    valor: centavos,
    valorPorProducto: z.boolean(),
    incluyeEnvio: z.boolean(),
    terminacion: z.enum(TERMINACIONES),
    /** Todos los que quedan con la regla. */
    productos: listaDe(visto.extend({ valorPropio: centavos.nullable().optional() })),
    /** Los que la dejan. Conservan su precio. */
    salen: listaDe(visto),
  })
  .refine((r) => sinRepetir([...r.productos, ...r.salen].map((p) => p.id)), {
    path: ['salen'],
    error: 'Un producto no puede quedarse y salir.',
  })

/** Recalcula el precio de todos los productos de la regla. */
export const guardarRegla = (
  actor: Actor,
  { productos: quedan, salen, version, ...campos }: z.output<typeof entradaGuardarRegla>,
) =>
  escribir(actor, 'guardarRegla', async (tx) => {
    const reglas = await reglasPorId(tx, [campos.id])
    if (version !== undefined) comprobarVersiones('regla', reglas, [{ id: campos.id, version }])
    else if (reglas.length) throw new ErrorDeNegocio('YA_EXISTE', 'Esta regla ya se había guardado.')

    const vistos = [...quedan, ...salen]
    const productos = await productosCompletos(
      tx,
      vistos.map((p) => p.id),
    )
    comprobarVersiones('producto', productos, vistos)
    const usan = await productosDeRegla(tx, campos.id)
    if (!usan.every((id) => vistos.some((p) => p.id === id)))
      throw new ErrorDeNegocio('CONFLICTO', 'Otra persona agregó un producto a esta regla.')

    const regla: Regla = { ...campos, version: version ?? 0 }
    const propios = new Map(quedan.map((p) => [p.id, p.valorPropio ?? null]))
    const despues = productos.map((p) =>
      propios.has(p.id)
        ? conRegla(p, regla, propios.get(p.id)!)
        : p.reglaId === regla.id
          ? { ...p, reglaId: null, valorPropio: null }
          : p,
    )
    comprobarPublicables(despues)
    const preciosCambiados = despues.filter(
      (p, i) => p.precioCentavos !== productos[i]!.precioCentavos,
    ).length
    return {
      antes: { reglas, productos },
      despues: { reglas: [regla], productos: despues },
      resumen: `Se guardó la regla ${regla.nombre}. ${cuantos(preciosCambiados, 'precio cambió', 'precios cambiaron')}`,
      responder: async () => ({ regla: (await reglasPorId(tx, [regla.id]))[0]!, preciosCambiados }),
    }
  })

export const entradaEliminarRegla = visto

/** Sus productos conservan el precio. */
export const eliminarRegla = (actor: Actor, d: z.output<typeof entradaEliminarRegla>) =>
  escribir(actor, 'eliminarRegla', async (tx) => {
    const reglas = await reglasPorId(tx, [d.id])
    comprobarVersiones('regla', reglas, [d])
    const productos = await productosCompletos(tx, await productosDeRegla(tx, d.id))
    return {
      antes: { reglas, productos },
      despues: {
        reglas: [],
        productos: productos.map((p) => ({ ...p, reglaId: null, valorPropio: null })),
      },
      resumen: `Se eliminó la regla ${reglas[0]!.nombre}`,
      responder: () => ({ productos: productos.length }),
    }
  })
