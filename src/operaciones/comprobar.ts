import 'server-only'
import { z } from 'zod'
import { MAXIMO_CENTAVOS } from '@/compartido/funciones/dinero'
import { faltaParaPublicar } from '@/compartido/funciones/falta-para-publicar'
import { ErrorDeNegocio } from '@/infraestructura/errores'
import type { ProductoCompleto } from '@/lecturas/productos'

/** Lo que la persona tenía en pantalla. */
export const visto = z.strictObject({ id: z.uuid(), version: z.int().positive() })
type Visto = z.output<typeof visto>

export const centavos = z.int().min(0).max(MAXIMO_CENTAVOS)
export const precio = centavos.min(1)

export const sinRepetir = (ids: (string | null)[]) => {
  const llenos = ids.filter((id) => id !== null)
  return new Set(llenos).size === llenos.length
}

/** Lista de registros distintos. */
export const listaDe = <T extends z.ZodType<{ id: string }>>(fila: T) =>
  z
    .array(fila)
    .max(500)
    .refine((filas) => sinRepetir(filas.map((f) => f.id)), 'Hay elementos repetidos.')

const NOMBRES = { producto: 'El producto', regla: 'La regla', marca: 'La marca' }

/** Falla si algo ya no existe o cambió desde que la persona lo vio. */
export function comprobarVersiones(
  que: keyof typeof NOMBRES,
  actuales: { id: string; version: number; nombre: string }[],
  vistos: Visto[],
) {
  const porId = new Map(actuales.map((x) => [x.id, x]))
  for (const { id, version } of vistos) {
    const actual = porId.get(id)
    if (!actual) throw new ErrorDeNegocio('NO_EXISTE', `${NOMBRES[que]} ya no existe.`)
    if (actual.version !== version)
      throw new ErrorDeNegocio('CONFLICTO', `Otra persona cambió «${actual.nombre}».`)
  }
}

/** Falla si alguno está en el catálogo sin foto o sin precio. */
export function comprobarPublicables(productos: ProductoCompleto[]) {
  const incompletos = productos.flatMap((p) => {
    const falta = faltaParaPublicar({ tieneFoto: p.fotoId !== null, precioCentavos: p.precioCentavos })
    return p.enCatalogo && falta.length ? [{ nombre: p.nombre, falta: falta.join(', ') }] : []
  })
  if (incompletos.length)
    throw new ErrorDeNegocio(
      'INCOMPLETO',
      productos.length === 1
        ? `Falta: ${incompletos[0]!.falta}.`
        : `Falta completar: ${incompletos.map((p) => `${p.nombre} (${p.falta})`).join('; ')}.`,
    )
}

export const cuantos = (n: number, uno: string, varios = `${uno}s`) => `${n} ${n === 1 ? uno : varios}`
