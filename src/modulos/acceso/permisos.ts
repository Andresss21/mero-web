import 'server-only'
import { PERMISOS, type Permiso } from '@/compartido/tipos/permisos'

const PAPELES: Record<string, readonly Permiso[]> = {
  gestion: PERMISOS,
}

/** Un papel desconocido no puede nada. */
export const permisosDe = (papel: string | null): readonly Permiso[] =>
  papel !== null && Object.hasOwn(PAPELES, papel) ? PAPELES[papel]! : []
