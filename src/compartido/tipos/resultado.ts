export type Codigo =
  | 'SIN_SESION'
  | 'FALTA_SEGUNDO_FACTOR'
  | 'SIN_PERMISO'
  | 'VALIDACION'
  | 'INCOMPLETO'
  | 'YA_EXISTE'
  | 'EN_USO'
  | 'NO_EXISTE'
  | 'CONFLICTO'
  | 'OCUPADO'
  | 'DESHACER_RECHAZADO'
  | 'INTERNO'

export type Falla = { ok: false; codigo: Codigo; mensaje: string; campos?: Record<string, string> }

export type Resultado<T> = { ok: true; datos: T; cambio?: { id: string; resumen: string } } | Falla
