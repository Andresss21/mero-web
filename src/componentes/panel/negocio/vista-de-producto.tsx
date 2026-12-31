'use client'
import { TarjetaCatalogo, TarjetaDestacado } from '@/compartido/componentes/tarjetas'
import { CajaVista, MarcoVista } from '@/compartido/componentes/vistas'
import type { FotoPublica } from '@/compartido/tipos/catalogo'
import type { Puesto } from '@/compartido/tipos/negocio'
import type { ProductoDelPanel } from '@/compartido/tipos/panel'
import { Mensaje } from '../basicos/mensaje'
import { usePanel } from '../marco/panel'

/** `pagina`: la tarjeta del catálogo a su tamaño real. Las demás, a escala del espacio que haya. */
export type Vista = 'catalogo' | 'destacado' | 'caja' | 'pagina'
type Producto = Pick<
  ProductoDelPanel,
  'nombre' | 'descripcion' | 'precioCentavos' | 'descuento' | 'color' | 'anchoCaja'
> & { foto: FotoPublica | null }

/** Las mismas piezas de la página, a escala. */
export function VistaDeProducto(p: { producto: Producto; vista?: Vista; puesto?: Puesto | null }) {
  const { ahora } = usePanel()
  const { producto, vista = 'catalogo' } = p
  if (vista === 'caja')
    return producto.foto ? (
      <CajaVista foto={producto.foto.chica} nombre={producto.nombre} anchoCaja={producto.anchoCaja} />
    ) : (
      <Mensaje tono="nota">Sin foto, no hay nada que poner en la caja.</Mensaje>
    )

  const { foto } = producto
  const Tarjeta = vista === 'destacado' ? TarjetaDestacado : TarjetaCatalogo
  const src = vista === 'destacado' ? foto?.grande : foto?.chica
  const tarjeta = (
    <Tarjeta
      modo={vista === 'pagina' ? 'pagina' : 'vista'}
      ahora={ahora}
      producto={{
        ...producto,
        precioCentavos: producto.precioCentavos ?? 0,
        puesto: p.puesto ?? null,
        foto: foto && src ? { src, ancho: foto.ancho, alto: foto.alto } : null,
      }}
    />
  )
  return vista === 'pagina' ? tarjeta : <MarcoVista de={vista}>{tarjeta}</MarcoVista>
}
