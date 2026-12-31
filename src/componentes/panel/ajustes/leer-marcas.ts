/** Una por renglón o separadas por comas. */
export const leerMarcas = (texto: string) =>
  texto
    .split(/[,;\n]/)
    .map((n) => n.trim())
    .filter(Boolean)

/** El servidor señala `nombres.2`: aquí dice cuál es. */
export function fallaDeMarcas(nombres: string[], campos: Record<string, string> = {}) {
  const [campo, mensaje] = Object.entries(campos)[0] ?? []
  const nombre = nombres[Number(campo?.split('.')[1])]
  return nombre ? `«${nombre}»: ${mensaje}` : mensaje
}
