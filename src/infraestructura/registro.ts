import 'server-only'

/**
 * Único lugar que escribe errores. No incluye el mensaje: el de la base trae los valores que se
 * intentaban guardar, y ahí hay costos.
 */
export function registrarError(donde: string, error: unknown) {
  const causas: object[] = []
  for (let e = error; e instanceof Error && causas.length < 5; e = e.cause) {
    const { code, constraint, table } = e as { code?: unknown; constraint?: unknown; table?: unknown }
    causas.push({
      tipo: e.name,
      codigo: code,
      restriccion: constraint,
      tabla: table,
      lugar: e.stack
        ?.split('\n')
        .filter((linea) => /^\s+at /.test(linea))
        .slice(0, 6)
        .map((linea) => linea.trim()),
    })
  }
  console.error(JSON.stringify({ nivel: 'error', donde, causas: causas.length ? causas : [typeof error] }))
}
