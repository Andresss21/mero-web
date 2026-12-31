'use client'
import { createContext, use, type ReactNode } from 'react'
import type { DatosPanel } from '@/compartido/tipos/panel'
import type { Permiso } from '@/compartido/tipos/permisos'

const Contexto = createContext<DatosPanel | null>(null)

/** Reparte lo que el marco leyó una sola vez. Al guardar, Next.js lo vuelve a enviar. */
export const ProveedorDelPanel = ({ datos, children }: { datos: DatosPanel; children: ReactNode }) => (
  <Contexto value={datos}>{children}</Contexto>
)

export function usePanel() {
  const datos = use(Contexto)
  if (!datos) throw new Error('usePanel solo funciona dentro del marco del panel.')
  return { datos, puede: (permiso: Permiso) => datos.permisos.includes(permiso) }
}
