import { useSyncExternalStore } from 'react'
import { useCatalogo } from '../catalogo/proveedor'
import { leer, leerEnServidor, suscribir } from './almacen'
import { resolverCaja } from './resolver-caja'

/** La caja con precios, total y lo que ya no está en el catálogo. */
export function useCaja() {
  const { catalogo, ahora } = useCatalogo()
  const { lineas, verificados, envio } = useSyncExternalStore(suscribir, leer, leerEnServidor)
  return { ...resolverCaja(lineas, catalogo, ahora, verificados), envio }
}

/** Solo cuántas unidades hay de un producto: así cada tarjeta se redibuja cuando cambia la suya. */
export const useCantidad = (id: string) =>
  useSyncExternalStore(
    suscribir,
    () => leer().lineas.find((l) => l.id === id)?.cantidad ?? 0,
    () => 0,
  )
