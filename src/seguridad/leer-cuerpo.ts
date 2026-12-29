import 'server-only'

/** `null` si pasa del máximo. Deja de leer ahí: el tamaño que anuncia el navegador puede ser falso. */
export async function leerCuerpo(solicitud: Request, maximo: number) {
  const partes: Uint8Array[] = []
  let total = 0
  for await (const parte of solicitud.body ?? []) {
    total += parte.length
    if (total > maximo) return null
    partes.push(parte)
  }
  return Buffer.concat(partes)
}
