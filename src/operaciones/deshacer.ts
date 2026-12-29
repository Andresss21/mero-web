import 'server-only'
import { isDeepStrictEqual } from 'node:util'
import { z } from 'zod'
import type { Tx } from '@/infraestructura/base'
import { ErrorDeNegocio, esRestriccion } from '@/infraestructura/errores'
import { productosCompletos } from '@/lecturas/productos'
import type { Actor } from '@/modulos/acceso'
import { cambioPorId, FORMATO, inventarioActivo } from '@/modulos/bitacora'
import { marcasPorId, ordenDeCategoria } from '@/modulos/catalogo'
import { leerPortada } from '@/modulos/portada'
import { reglasPorId } from '@/modulos/precios'
import { escribir } from './escribir'
import type { Estado } from './estado'
import { conRegla } from './precio-de-regla'

const PLAZO = 60 * 60 * 1000

export const entradaDeshacer = z.strictObject({ cambioId: z.uuid() })

const rechazar = (motivo: string) => new ErrorDeNegocio('DESHACER_RECHAZADO', motivo)
const CAMBIO_DESPUES = 'Algo cambió después, así que ya no se puede deshacer.'

/** Deja como estaba lo que tocó un cambio, si nadie lo ha tocado después. Es otro cambio. */
export async function deshacerCambio(actor: Actor, { cambioId }: z.output<typeof entradaDeshacer>) {
  try {
    return await escribir(actor, 'deshacerCambio', async (tx) => {
      const cambio = await cambioPorId(tx, cambioId)
      if (!cambio || cambio.usuarioId === null || cambio.usuarioId !== actor.usuarioId)
        throw rechazar('Solo lo puede deshacer quien hizo el cambio.')
      if (cambio.revierteId) throw rechazar('Este cambio ya deshizo otro.')
      if (cambio.formato !== FORMATO || Date.now() - cambio.creadoEn.getTime() > PLAZO)
        throw rechazar('Pasó más de una hora.')

      const antes = cambio.antes as Estado
      const despues = cambio.despues as Estado
      const actual = await releer(tx, antes, despues)
      if (!sigueIgual(actual, despues)) throw rechazar(CAMBIO_DESPUES)

      // El lugar en la lista solo se restaura si el cambio lo tocó; de eso se encarga `orden`.
      const posiciones = new Map(actual.productos.map((p) => [p.id, p.posicion]))
      const productos = (antes.productos ?? []).map((p) => ({
        ...p,
        posicion: posiciones.get(p.id) ?? p.posicion,
      }))
      await comprobarReglas(tx, productos, antes.reglas ?? [])
      const resumen = `Se deshizo: ${cambio.resumen}`
      return {
        antes: actual,
        despues: { ...antes, productos },
        resumen,
        revierteId: cambio.id,
        responder: () => ({ resumen }),
      }
    })
  } catch (error) {
    if (esRestriccion(error)) throw rechazar(CAMBIO_DESPUES)
    throw error
  }
}

/** Lo mismo que tocó el cambio, como está ahora. */
async function releer(tx: Tx, antes: Estado, despues: Estado) {
  const idsDe = (parte: 'productos' | 'reglas' | 'marcas') => [
    ...new Set([...(antes[parte] ?? []), ...(despues[parte] ?? [])].map((x) => x.id)),
  ]
  const orden: Record<string, string[]> = {}
  for (const c of Object.keys(despues.orden ?? {}))
    orden[c] = (await ordenDeCategoria(tx, c)).map((p) => p.id)
  return {
    productos: await productosCompletos(tx, idsDe('productos')),
    reglas: await reglasPorId(tx, idsDe('reglas')),
    marcas: await marcasPorId(tx, idsDe('marcas')),
    orden,
    ...(despues.portada && { portada: await leerPortada(tx) }),
    ...(despues.inventarioActivo !== undefined && { inventarioActivo: await inventarioActivo(tx) }),
  }
}

function sigueIgual(actual: Estado, despues: Estado) {
  const versiones = (filas: { id: string; version: number }[] = []) =>
    filas.map((x) => `${x.id} ${x.version}`).sort()
  return (
    (['productos', 'reglas', 'marcas'] as const).every((parte) =>
      isDeepStrictEqual(versiones(actual[parte]), versiones(despues[parte])),
    ) &&
    isDeepStrictEqual(actual.orden, despues.orden ?? {}) &&
    isDeepStrictEqual(actual.portada, despues.portada) &&
    actual.inventarioActivo === despues.inventarioActivo
  )
}

/** Un producto no puede volver a una regla que ahora le daría otro precio. */
async function comprobarReglas(
  tx: Tx,
  productos: NonNullable<Estado['productos']>,
  restauradas: NonNullable<Estado['reglas']>,
) {
  const ids = [...new Set(productos.flatMap((p) => p.reglaId ?? []))]
  const reglas = new Map([...(await reglasPorId(tx, ids)), ...restauradas].map((r) => [r.id, r]))
  for (const p of productos) {
    if (!p.reglaId) continue
    const regla = reglas.get(p.reglaId)
    if (!regla || conRegla(p, regla, p.valorPropio).precioCentavos !== p.precioCentavos)
      throw rechazar(CAMBIO_DESPUES)
  }
}
