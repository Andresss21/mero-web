export const PERMISOS = [
  'panel:leer',
  'costos:leer',
  'metricas:leer',
  'catalogo:escribir',
  'precios:escribir',
  'portada:escribir',
  'ajustes:escribir',
] as const
export type Permiso = (typeof PERMISOS)[number]
