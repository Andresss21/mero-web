'use client'
import { useRouter } from 'next/navigation'
import { useTransition } from 'react'
import { Boton } from '../basicos/boton'

/** Vuelve a leer los datos sin recargar el navegador. */
export function Reintentar() {
  const router = useRouter()
  const [ocupado, empezar] = useTransition()
  return (
    <Boton ocupado={ocupado && 'Cargando…'} onClick={() => empezar(() => router.refresh())}>
      Intentar de nuevo
    </Boton>
  )
}
