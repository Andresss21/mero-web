import { useRef } from 'react'
import type { ProductoPublico } from '@/compartido/tipos/catalogo'
import { Mero } from '../comunes/mero'
import { useAnimacion } from '../movimiento/use-animacion'
import css from './caja-fisica.module.css'
import { moverCaja } from './mover-caja'

/** Más no se distinguen. El contador del encabezado dice cuántas hay. */
const MAXIMO_A_LA_VISTA = 12

/** Los productos dentro de la caja. Con movimiento reducido se ven acomodados. */
export function CajaFisica({ productos }: { productos: ProductoPublico[] }) {
  const ref = useRef<HTMLDivElement>(null)
  useAnimacion(ref, ({ quieto }) => (quieto ? undefined : moverCaja(ref.current!)))
  return (
    <div className={css.caja} ref={ref}>
      {/* eslint-disable @next/next/no-img-element -- archivos fijos, ya en su tamaño */}
      <img src="/compartido/caja-atras.webp" width={1500} height={1050} alt="" loading="lazy" />
      <div className={css.mero} data-parte="mero">
        <Mero pose="asoma" />
      </div>
      <div className={css.monton} data-parte="monton">
        {productos.slice(0, MAXIMO_A_LA_VISTA).map(({ id, anchoCaja, fotos: [foto] }, i) =>
          foto ? (
            <img
              key={id}
              // La caja no ocupa toda la imagen: la vista del dashboard aplica el mismo 92 %.
              style={{ '--lugar': i, width: `${anchoCaja * 0.92}%` } as React.CSSProperties}
              src={foto.chica}
              width={foto.ancho}
              height={foto.alto}
              alt=""
            />
          ) : null,
        )}
      </div>
      <img
        className={css.frente}
        src="/compartido/caja-frente.webp"
        width={1500}
        height={1050}
        alt=""
        loading="lazy"
      />
      {/* eslint-enable @next/next/no-img-element */}
      <button type="button" className={css.sacudir} aria-label="Sacudir la caja" />
    </div>
  )
}
