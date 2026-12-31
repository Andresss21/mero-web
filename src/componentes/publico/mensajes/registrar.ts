import type { Registro } from '@/compartido/tipos/consultas'

type SinEnvio<T> = T extends { tipo: 'consulta' } ? Omit<T, 'tipo' | 'id' | 'codigo'> : never
/** Lo que se cuenta de un clic que abre WhatsApp. */
export type DatosDeConsulta = SinEnvio<Registro>

/** Fuera de `https` y `localhost` no existe `randomUUID`: el registro se descarta y lo demás sigue. */
export const nuevoId = (): string => ('randomUUID' in crypto ? crypto.randomUUID() : '')

/** Solo son métricas: se envían en segundo plano y ningún error llega a quien visita la página. */
export function registrar(dato: Registro) {
  try {
    const cuerpo = new Blob([JSON.stringify(dato)], { type: 'application/json' })
    const ruta = '/api/publico/registro'
    if (!navigator.sendBeacon?.(ruta, cuerpo))
      fetch(ruta, { method: 'POST', body: cuerpo, keepalive: true }).catch(() => {})
  } catch {
    // Un bloqueador, por ejemplo.
  }
}
