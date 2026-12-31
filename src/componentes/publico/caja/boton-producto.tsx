'use client'
import { useRef } from 'react'
import { flushSync } from 'react-dom'
import { precioVigente } from '@/compartido/funciones/precio-vigente'
import type { ProductoPublico } from '@/compartido/tipos/catalogo'
import { useCatalogo } from '../catalogo/proveedor'
import boton from '../comunes/boton.module.css'
import { agregar, cambiarCantidad } from './almacen'
import css from './boton-producto.module.css'
import { Cantidad } from './cantidad'
import { useCantidad } from './use-caja'
import { volarALaCaja } from './volar-a-la-caja'

type Props = {
  producto: ProductoPublico
  /** Del mismo tamaño en cualquier pantalla. Sin esto se ajusta a la tarjeta del catálogo. */
  amplio?: boolean
}

/** «Agregar a la caja». Con el producto adentro, muestra cuántos hay. */
export function BotonProducto({ producto: p, amplio }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const { ahora } = useCatalogo()
  const cantidad = useCantidad(p.id)

  /** El botón que se tocó desaparece: el foco pasa al que ocupa su lugar. */
  const cambiar = (hacer: () => void) => {
    const antes = cantidad > 0
    flushSync(hacer)
    if (antes !== !!ref.current!.querySelector('output'))
      ref.current!.querySelector<HTMLElement>('button:last-child')!.focus({ preventScroll: true })
  }
  const foto = () => ref.current!.closest('article')?.querySelector<HTMLElement>('[data-pieza=foto]')

  return (
    <div className={amplio ? undefined : css.accion} ref={ref}>
      {cantidad ? (
        <Cantidad
          nombre={p.nombre}
          cantidad={cantidad}
          alCambiar={(n) => {
            if (n > cantidad) volarALaCaja(foto())
            cambiar(() => cambiarCantidad(p.id, n))
          }}
        />
      ) : (
        <button
          type="button"
          className={`${boton.boton} ${css.agregar}`}
          aria-label={`Agregar a la caja: ${p.nombre}`}
          onClick={() => {
            volarALaCaja(foto())
            cambiar(() => agregar(p, precioVigente(p.precioCentavos, p.descuento, ahora).finalCentavos))
          }}
        >
          Agregar<span> a la caja</span>
        </button>
      )}
    </div>
  )
}
