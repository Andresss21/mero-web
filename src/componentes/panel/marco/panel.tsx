'use client'
import { useRouter } from 'next/navigation'
import { createContext, use, useEffect, type ReactNode } from 'react'
import type { DatosPanel } from '@/compartido/tipos/panel'
import type { Permiso } from '@/compartido/tipos/permisos'
import { useSalida } from './salida'

const Contexto = createContext<DatosPanel | null>(null)

const UN_MINUTO = 60_000

/**
 * Reparte lo que el marco leyó una sola vez. Al guardar, Next.js lo vuelve a enviar. También se refresca al
 * volver a la pestaña, salvo que haya algo sin guardar: si la sesión venció, refrescar llevaría a iniciarla.
 */
export function ProveedorDelPanel({ datos, children }: { datos: DatosPanel; children: ReactNode }) {
  const router = useRouter()
  const { hayCambios } = useSalida()
  useEffect(() => {
    const leidos = Date.now()
    const alVolver = () => {
      if (!document.hidden && !hayCambios() && Date.now() - leidos > UN_MINUTO) router.refresh()
    }
    document.addEventListener('visibilitychange', alVolver)
    return () => document.removeEventListener('visibilitychange', alVolver)
  }, [datos, router, hayCambios])
  return <Contexto value={datos}>{children}</Contexto>
}

export function usePanel() {
  const datos = use(Contexto)
  if (!datos) throw new Error('usePanel solo funciona dentro del marco del panel.')
  return { datos, puede: (permiso: Permiso) => datos.permisos.includes(permiso) }
}
