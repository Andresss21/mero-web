/** Productos que la portada muestra de cada categoría. */
export const VISIBLES_POR_CATEGORIA = 2

/** Letras que admite cada texto. */
export const LARGO = { producto: 120, descripcion: 500, marca: 60, regla: 60 }

export const PUESTOS = [1, 2, 3, 4, 5] as const
export type Puesto = (typeof PUESTOS)[number]

/** Grados que se inclina cada destacado, según su puesto. */
export const GIROS: Record<Puesto, number> = { 1: -3, 2: 3, 3: -3, 4: 7, 5: -7 }

/** Unidades de una misma pieza que caben en la caja. */
export const MAXIMO_POR_PIEZA = 9

/** NIST pide 15 cuando la clave es el único factor. Sin reglas de mayúsculas ni símbolos. */
export const CLAVE_MINIMA = 15
export const CLAVE_MAXIMA = 128
