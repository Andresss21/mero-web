import { leerDinero } from '@/compartido/funciones/dinero'

/** Como `leerDinero`, pero acepta la coma decimal: `89.5` y `89,5`. Sirve también para porcentajes. */
export const leerImporte = (texto: string) =>
  leerDinero(texto.trim().replace(/^(\$?\s*\d+),(\d{1,2})$/, '$1.$2'))
