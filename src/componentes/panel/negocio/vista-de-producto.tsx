'use client'
import { TarjetaCatalogo } from '@/compartido/componentes/tarjetas'
import { MarcoVista } from '@/compartido/componentes/vistas'
import type { ProductoDelPanel } from '@/compartido/tipos/panel'
import { usePanel } from '../marco/panel'

/** La misma tarjeta de la página, a escala. */
export function VistaDeProducto({ producto: p }: { producto: ProductoDelPanel }) {
  const { ahora } = usePanel()
  return (
    <MarcoVista de="catalogo">
      <TarjetaCatalogo
        modo="vista"
        ahora={ahora}
        producto={{
          ...p,
          precioCentavos: p.precioCentavos ?? 0,
          puesto: null,
          foto: p.foto && { src: p.foto.chica, ancho: p.foto.ancho, alto: p.foto.alto },
        }}
      />
    </MarcoVista>
  )
}
