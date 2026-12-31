import type { Falla } from '@/compartido/tipos/resultado'

/** Donde no hay textos en conflicto: lo de los demás ya se ve, basta revisar y repetir. */
export const conConflicto = (falla: Falla | undefined) =>
  falla?.codigo === 'CONFLICTO'
    ? `${falla.mensaje} Lo que se ve ya está al día: conviene revisarlo e intentar de nuevo.`
    : falla?.mensaje
