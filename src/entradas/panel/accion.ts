import 'server-only'
import { unstable_rethrow } from 'next/navigation'
import { z } from 'zod'
import { es } from 'zod/locales'
import type { Permiso } from '@/compartido/tipos/permisos'
import type { Resultado } from '@/compartido/tipos/resultado'
import { vencer } from '@/infraestructura/cache'
import { aFalla, ErrorDeNegocio } from '@/infraestructura/errores'
import { registrarError } from '@/infraestructura/registro'
import type { Actor } from '@/modulos/acceso'
import type { Escrito } from '@/operaciones/escribir'
import { conPermiso } from '@/seguridad/con-permiso'

z.config(es())

function validar<E extends z.ZodType>(esquema: E, entrada: unknown): z.output<E> {
  const r = esquema.safeParse(entrada)
  if (r.success) return r.data
  const campos: Record<string, string> = {}
  for (const { path, message } of r.error.issues) campos[path.join('.')] ??= message
  throw new ErrorDeNegocio('VALIDACION', 'Hay datos por corregir.', campos)
}

/** Única forma de publicar una escritura. Sus archivos llevan `'use server'` y solo exportan esto. */
export const accion =
  <E extends z.ZodType, T>(a: {
    permiso: Permiso
    esquema: E
    ejecutar: (actor: Actor, datos: z.output<E>) => Promise<Escrito<T>>
  }) =>
  async (entrada: z.input<E>): Promise<Resultado<T>> => {
    let escrito: Escrito<T>
    try {
      const actor = await conPermiso(a.permiso)
      escrito = await a.ejecutar(actor, validar(a.esquema, entrada))
    } catch (error) {
      unstable_rethrow(error)
      return aFalla(error, `accion ${a.ejecutar.name}`)
    }
    try {
      vencer(escrito.eventos)
    } catch (error) {
      // Ya se guardó: responder con un error haría que se repita el cambio.
      registrarError('vencer caché', error)
    }
    return { ok: true, datos: escrito.datos, ...(escrito.cambio && { cambio: escrito.cambio }) }
  }

/** Única forma de publicar una consulta del dashboard. */
export const lectura =
  <T>(l: { permiso: Permiso; ejecutar: (actor: Actor) => Promise<T> }) =>
  async (): Promise<Resultado<T>> => {
    try {
      return { ok: true, datos: await l.ejecutar(await conPermiso(l.permiso)) }
    } catch (error) {
      // Next.js usa excepciones propias para saber que una pantalla depende de la sesión.
      unstable_rethrow(error)
      return aFalla(error, `lectura ${l.ejecutar.name}`)
    }
  }
