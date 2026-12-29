import 'server-only'
import { z } from 'zod'
import { claveDeMarca } from '@/compartido/funciones/texto'
import { ErrorDeNegocio } from '@/infraestructura/errores'
import type { Actor } from '@/modulos/acceso'
import { cambiarMarca, marcaPorId } from '@/modulos/catalogo'
import { escribir } from './escribir'

export const entradaEditarMarca = z.strictObject({
  id: z.uuid(),
  version: z.int().positive(),
  activa: z.boolean(),
  nombre: z
    .string()
    .trim()
    .min(1, 'Falta el nombre.')
    .max(60, 'Admite hasta 60 caracteres.')
    .refine((n) => claveDeMarca(n) !== '', 'Debe llevar letras o números.'),
})

export const editarMarca = (actor: Actor, datos: z.output<typeof entradaEditarMarca>) =>
  escribir({ ambito: 'panel', actor }, async (tx) => {
    const antes = await marcaPorId(tx, datos.id)
    if (!antes) throw new ErrorDeNegocio('NO_EXISTE', 'La marca ya no existe.')
    if (antes.version !== datos.version)
      throw new ErrorDeNegocio('CONFLICTO', 'Otra persona cambió esta marca.')
    const despues = await cambiarMarca(tx, datos)
    return {
      datos: despues,
      eventos: ['marcas.cambio'],
      cambio: { operacion: 'editarMarca', resumen: `Se guardó la marca ${despues.nombre}`, antes, despues },
    }
  })
