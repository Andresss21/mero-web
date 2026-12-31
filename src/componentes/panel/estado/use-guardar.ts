'use client'
import { useRouter } from 'next/navigation'
import { startTransition, useRef, useState, useTransition } from 'react'
import type { Falla, Resultado } from '@/compartido/tipos/resultado'
import { useAvisos } from '../marco/avisos'

const SIN_CONEXION: Falla = {
  ok: false,
  codigo: 'INTERNO',
  mensaje: 'No se pudo guardar. Conviene revisar la conexión e intentar de nuevo.',
}

/**
 * Guarda una vez a la vez, avisa y deja en `falla` lo que salió mal. `alGuardar` corre junto con los
 * datos nuevos: así la pantalla no muestra por un instante los anteriores.
 *
 * `refrescar`: solo para lo que no vence la caché de la página; lo demás ya trae el panel actualizado.
 */
export function useGuardar<E, T>(
  accion: (entrada: E) => Promise<Resultado<T>>,
  {
    refrescar = false,
    sePuedeDeshacer = true,
    agregarAlAviso,
  }: {
    refrescar?: boolean
    sePuedeDeshacer?: boolean
    /** Algo más que decir después del resumen del servidor. */
    agregarAlAviso?: (datos: T) => string
  } = {},
) {
  const [falla, setFalla] = useState<Falla>()
  const [ocupado, empezar] = useTransition()
  const enCurso = useRef(false)
  const router = useRouter()
  const { avisar, pedirSesion } = useAvisos()

  const guardar = (entrada: E, alGuardar?: (datos: T) => void, alFallar?: () => void) => {
    if (enCurso.current) return
    enCurso.current = true
    setFalla(undefined)
    empezar(async () => {
      // Sin conexión, la llamada lanza un error; sin atraparlo, reemplazaría toda la pantalla.
      const r = await accion(entrada).catch(() => SIN_CONEXION)
      enCurso.current = false
      startTransition(() => {
        if (r.ok) {
          const resumen = r.cambio?.resumen ?? 'No había nada que cambiar'
          avisar(resumen + (agregarAlAviso?.(r.datos) ?? ''), sePuedeDeshacer ? r.cambio?.id : undefined)
          if (refrescar) router.refresh()
          return alGuardar?.(r.datos)
        }
        alFallar?.()
        if (r.codigo === 'SIN_SESION' || r.codigo === 'FALTA_SEGUNDO_FACTOR') return pedirSesion(r.codigo)
        setFalla(r)
        if (r.codigo === 'CONFLICTO' || r.codigo === 'NO_EXISTE') router.refresh()
      })
    })
  }
  return { guardar, ocupado, falla, olvidarFalla: () => setFalla(undefined) }
}
