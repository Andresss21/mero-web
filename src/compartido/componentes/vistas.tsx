import css from './vistas.module.css'

/**
 * Muestra una tarjeta con `modo="vista"` como se ve en la página en una pantalla de 1440 × 810, a la
 * escala del espacio que haya.
 */
export const MarcoVista = ({ de, children }: { de: 'catalogo' | 'destacado'; children: React.ReactNode }) => (
  <div className={css.marco}>
    <div className={css[de]}>{children}</div>
  </div>
)

/** Un producto quieto dentro de la caja, para ajustar su tamaño. La caja con física es de la página. */
export const CajaVista = ({
  foto,
  nombre,
  anchoCaja,
}: {
  foto: string
  nombre: string
  anchoCaja: number
}) => (
  <div className={css.caja}>
    {/* eslint-disable @next/next/no-img-element -- archivos fijos, ya en su tamaño */}
    <img src="/compartido/caja-atras.webp" width={1500} height={1050} alt="" />
    {/* La caja no ocupa toda la imagen: la página aplica el mismo 92 %. */}
    <img
      className={css.pieza}
      style={{ width: `${anchoCaja * 0.92}%` }}
      src={foto}
      alt={`${nombre} dentro de la caja`}
    />
    <img src="/compartido/caja-frente.webp" width={1500} height={1050} alt="" />
    {/* eslint-enable @next/next/no-img-element */}
  </div>
)
