'use client'
import { createContext, useContext } from 'react'
import { useAhora } from '@/compartido/funciones/use-ahora'
import type { CatalogoPublico } from '@/compartido/tipos/catalogo'

const Contexto = createContext<{ catalogo: CatalogoPublico; ahora: number } | null>(null)

/** Una sola lectura del catálogo y un solo reloj para toda la página. */
export function ProveedorCatalogo(props: { catalogo: CatalogoPublico; children: React.ReactNode }) {
  const { catalogo, children } = props
  const ahora = useAhora(
    catalogo.generadoEn,
    catalogo.productos.map((p) => p.descuento?.fin),
  )
  return <Contexto value={{ catalogo, ahora }}>{children}</Contexto>
}

export function useCatalogo() {
  const valor = useContext(Contexto)
  if (!valor) throw new Error('useCatalogo se usa dentro de ProveedorCatalogo.')
  return valor
}
