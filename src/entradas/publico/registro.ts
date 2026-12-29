import 'server-only'
import { after } from 'next/server'
import { z } from 'zod'
import { PATRON_DE_CODIGO } from '@/compartido/funciones/codigo'
import { MAXIMO_CENTAVOS } from '@/compartido/funciones/dinero'
import type { Registro } from '@/compartido/tipos/consultas'
import { esRestriccion } from '@/infraestructura/errores'
import { registrarError } from '@/infraestructura/registro'
import { preciosDeAhora } from '@/lecturas/publica'
import { registrarConsulta, registrarEvento } from '@/modulos/consultas'
import { ruta } from './ruta'
import { cantidad, lineasDe } from './verificar'

const texto = z.string().max(200)
const consulta = { tipo: z.literal('consulta'), id: z.uuid(), codigo: z.string().regex(PATRON_DE_CODIGO) }

const esquema = z.union([
  z.discriminatedUnion('via', [
    z.strictObject({
      ...consulta,
      via: z.literal('caja'),
      lineas: lineasDe(z.strictObject({ id: z.uuid(), cantidad })),
    }),
    z.strictObject({
      ...consulta,
      via: z.literal('presupuesto'),
      busca: texto,
      uso: texto,
      montoCentavos: z.int().positive().max(MAXIMO_CENTAVOS).nullable(),
    }),
    z.strictObject({
      ...consulta,
      via: z.literal('otro_modelo'),
      categoriaId: texto.optional(),
      termino: texto.optional(),
    }),
    z.strictObject({ ...consulta, via: z.literal('contacto') }),
  ]),
  z.strictObject({ tipo: z.literal('caja_iniciada'), id: z.uuid() }),
  z.strictObject({ tipo: z.literal('busqueda_sin_resultado'), id: z.uuid(), termino: texto }),
]) satisfies z.ZodType<Registro>

/** Responde antes de guardar: así nadie averigua por la respuesta, ni por su demora, qué se descartó. */
export const registro = ruta('registro', esquema, (dato) => {
  after(async () => {
    try {
      await guardar(dato)
    } catch (error) {
      // Una categoría inventada, por ejemplo. No es una falla nuestra.
      if (!esRestriccion(error)) registrarError('registro', error)
    }
  })
  return new Response(null, { status: 204 })
})

async function guardar(dato: Registro) {
  if (dato.tipo !== 'consulta') return registrarEvento(dato)
  if (dato.via !== 'caja') return registrarConsulta(dato, [])
  const precios = await preciosDeAhora(dato.lineas.map((l) => l.id))
  await registrarConsulta(
    dato,
    dato.lineas.flatMap((l) => {
      const p = precios.get(l.id)
      return p
        ? [{ productoId: l.id, nombre: p.nombre, precioCentavos: p.centavos, cantidad: l.cantidad }]
        : []
    }),
  )
}
