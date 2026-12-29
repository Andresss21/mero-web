// Listas cerradas. De cada una salen el tipo, la validación y el CHECK de la base.
// Agregar un valor pide una migración: `pnpm db:generar`.
export const COLORES = ['azul', 'rosa', 'azul_claro', 'blanco'] as const
export type Color = (typeof COLORES)[number]

export const TIPOS_DE_REGLA = ['porcentaje', 'monto'] as const
export type TipoDeRegla = (typeof TIPOS_DE_REGLA)[number]

export const TERMINACIONES = ['exacta', '95', '99'] as const
export type Terminacion = (typeof TERMINACIONES)[number]

export const VIAS = ['caja', 'presupuesto', 'otro_modelo', 'contacto'] as const
export type Via = (typeof VIAS)[number]

export const TIPOS_DE_EVENTO = ['caja_iniciada', 'busqueda_sin_resultado'] as const
export type TipoDeEvento = (typeof TIPOS_DE_EVENTO)[number]

export const ALMACENES = ['blob', 'ejemplo'] as const
export type Almacen = (typeof ALMACENES)[number]

export const TIPOS_DE_ACTOR = ['persona', 'sistema', 'integracion'] as const
export type TipoDeActor = (typeof TIPOS_DE_ACTOR)[number]
