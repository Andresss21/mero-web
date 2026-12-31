import type { Falla } from '@/compartido/tipos/resultado'

/** Donde solo hay marcas y no textos: la lista ya se actualizó, basta revisar y repetir. */
export const conConflicto = (falla: Falla | undefined) =>
  falla?.codigo === 'CONFLICTO'
    ? `${falla.mensaje} La lista ya está al día: conviene revisarla y aplicar de nuevo.`
    : falla?.mensaje
