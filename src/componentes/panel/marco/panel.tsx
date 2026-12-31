'use client'
import { useRouter } from 'next/navigation'
import { createContext, use, useEffect, type ReactNode } from 'react'
import { useAhora } from '@/compartido/funciones/use-ahora'
import type { DatosPanel } from '@/compartido/tipos/panel'
import type { Permiso } from '@/compartido/tipos/permisos'
import { useSalida } from './salida'

const Contexto = createContext<{ datos: DatosPanel; ahora: number } | null>(null)

const UN_MINUTO = 60_000

/**
 * Reparte lo que el marco leyó una sola vez. Al guardar, Next.js lo vuelve a enviar. También se refresca al
 * volver a la pestaña, salvo que haya algo sin guardar: si la sesión venció, refrescar llevaría a iniciarla.
 */
export function ProveedorDelPanel(p: { datos: DatosPanel; hora: string; children: ReactNode }) {
  const { datos } = p
  const ahora = useAhora(
    p.hora,
    datos.productos.map((x) => x.descuento?.fin),
  )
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
  return <Contexto value={{ datos, ahora }}>{p.children}</Contexto>
}

export function usePanel() {
  const panel = use(Contexto)
  if (!panel) throw new Error('usePanel solo funciona dentro del marco del panel.')
  const { datos, ahora } = panel
  return { datos, ahora, puede: (permiso: Permiso) => datos.permisos.includes(permiso) }
}
