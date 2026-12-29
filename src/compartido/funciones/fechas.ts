const ZONA = 'America/El_Salvador'
const DIFERENCIA = 6 * 60 * 60 * 1000 // UTC−6 todo el año.

/** Instante → `2027-01-31T18:00`, como lo pide un campo `datetime-local`. */
export const fechaLocal = (instante: Date | string) =>
  new Date(new Date(instante).getTime() - DIFERENCIA).toISOString().slice(0, 16)

/** `2027-01-31T18:00` en hora de El Salvador → instante. `null` si la fecha no existe. */
export function instanteDesdeElSalvador(local: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(local)) return null
  const instante = new Date(`${local}:00-06:00`)
  // JavaScript convierte el 31 de febrero en 3 de marzo: ir y volver lo detecta.
  return !Number.isNaN(instante.getTime()) && fechaLocal(instante) === local ? instante : null
}

const formato = new Intl.DateTimeFormat('es-SV', {
  timeZone: ZONA,
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
})

/** `31 ene, 6:00 p. m.` Los espacios especiales varían entre Node y cada navegador. */
export const textoDeFecha = (instante: Date | string) =>
  formato.format(new Date(instante)).replace(/\s/g, ' ')
