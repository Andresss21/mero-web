'use client'
import { useCallback, useSyncExternalStore } from 'react'

const ESPERA_MAXIMA = 2 ** 31 - 1 // setTimeout no admite más: unos 24 días.

/**
 * Hora con la que se calculan los precios. Empieza en la del servidor, para que el primer dibujo
 * coincida, y solo cambia cuando vence un descuento. `vencimientos` son los `fin` de los descuentos.
 */
export function useAhora(horaDelServidor: string, vencimientos: (string | null | undefined)[]) {
  const inicio = Date.parse(horaDelServidor)
  // Un texto, para que una lista nueva con las mismas fechas no reinicie el temporizador.
  const clave = vencimientos.filter(Boolean).join()

  const leer = useCallback(() => {
    const reloj = Date.now()
    return Math.max(inicio, ...fechas(clave).filter((fin) => fin <= reloj))
  }, [inicio, clave])

  const suscribir = useCallback(
    (avisar: () => void) => {
      let temporizador: ReturnType<typeof setTimeout> | undefined
      const programar = () => {
        clearTimeout(temporizador)
        const reloj = Date.now()
        const proximo = Math.min(...fechas(clave).filter((fin) => fin > reloj))
        if (Number.isFinite(proximo))
          temporizador = setTimeout(revisar, Math.min(proximo - reloj, ESPERA_MAXIMA))
      }
      const revisar = () => {
        avisar()
        programar()
      }
      // El navegador atrasa los temporizadores de una pestaña oculta.
      document.addEventListener('visibilitychange', revisar)
      programar()
      return () => {
        clearTimeout(temporizador)
        document.removeEventListener('visibilitychange', revisar)
      }
    },
    [clave],
  )

  return useSyncExternalStore(suscribir, leer, () => inicio)
}

const fechas = (clave: string) => (clave ? clave.split(',').map((f) => Date.parse(f)) : [])
