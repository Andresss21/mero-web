import 'server-only'
import { z } from 'zod'
import { claveDeMarca } from '@/compartido/funciones/texto'
import { LARGO } from '@/compartido/tipos/negocio'
import type { Marca } from '@/compartido/tipos/panel'
import { ErrorDeNegocio } from '@/infraestructura/errores'
import type { Actor } from '@/modulos/acceso'
import { marcasPorId, marcasPorNombre, productosDeMarca } from '@/modulos/catalogo'
import { comprobarVersiones, cuantos, visto } from './comprobar'
import { escribir } from './escribir'

export const nombreDeMarca = z
  .string()
  .trim()
  .min(1, 'Falta el nombre.')
  .max(LARGO.marca, `Admite hasta ${LARGO.marca} caracteres.`)
  .refine((n) => claveDeMarca(n) !== '', 'Debe llevar letras o números.')

export const marcaNueva = (nombre: string): Marca => ({
  id: crypto.randomUUID(),
  nombre,
  activa: true,
  version: 0,
})

export const entradaCrearMarcas = z.strictObject({ nombres: z.array(nombreDeMarca).min(1).max(50) })

/** Las que ya existían se devuelven aparte, sin tocarlas. */
export const crearMarcas = (actor: Actor, { nombres }: z.output<typeof entradaCrearMarcas>) =>
  escribir(actor, 'crearMarcas', async (tx) => {
    const existentes = await marcasPorNombre(tx, nombres)
    const vistas = new Set(existentes.map((m) => claveDeMarca(m.nombre)))
    const nuevas = nombres
      .filter((n) => !vistas.has(claveDeMarca(n)) && vistas.add(claveDeMarca(n)))
      .map(marcaNueva)
    return {
      antes: { marcas: [] },
      despues: { marcas: nuevas },
      resumen: `Se ${nuevas.length === 1 ? 'agregó' : 'agregaron'} ${cuantos(nuevas.length, 'marca')}`,
      responder: () => ({ creadas: nuevas.map((m) => ({ ...m, version: 1 })), existentes }),
    }
  })

export const entradaEditarMarca = visto.extend({ nombre: nombreDeMarca, activa: z.boolean() })

export const editarMarca = (actor: Actor, datos: z.output<typeof entradaEditarMarca>) =>
  escribir(actor, 'editarMarca', async (tx) => {
    const antes = { marcas: await marcasPorId(tx, [datos.id]) }
    comprobarVersiones('marca', antes.marcas, [datos])
    return {
      antes,
      despues: { marcas: [datos] },
      resumen: `Se guardó la marca ${datos.nombre}`,
      responder: async () => (await marcasPorId(tx, [datos.id]))[0]!,
    }
  })

export const entradaBorrarMarca = visto

export const borrarMarca = (actor: Actor, datos: z.output<typeof entradaBorrarMarca>) =>
  escribir(actor, 'borrarMarca', async (tx) => {
    const antes = { marcas: await marcasPorId(tx, [datos.id]) }
    comprobarVersiones('marca', antes.marcas, [datos])
    const usos = await productosDeMarca(tx, datos.id)
    if (usos)
      throw new ErrorDeNegocio(
        'EN_USO',
        `La ${usos === 1 ? 'usa' : 'usan'} ${cuantos(usos, 'producto')}. Se puede retirar en vez de borrar.`,
      )
    return {
      antes,
      despues: { marcas: [] },
      resumen: `Se borró la marca ${antes.marcas[0]!.nombre}`,
      responder: () => ({ id: datos.id }),
    }
  })
