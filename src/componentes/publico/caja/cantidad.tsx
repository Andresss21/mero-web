import { MAXIMO_POR_PIEZA } from '@/compartido/tipos/negocio'
import css from './cantidad.module.css'

type Props = { nombre: string; cantidad: number; alCambiar: (cantidad: number) => void }

/** Restar en 1 la saca. */
export function Cantidad({ nombre, cantidad, alCambiar }: Props) {
  const lleno = cantidad >= MAXIMO_POR_PIEZA
  return (
    <div className={css.cantidad}>
      <button type="button" aria-label={`Quitar uno de ${nombre}`} onClick={() => alCambiar(cantidad - 1)} />
      <output>{cantidad}</output>
      {/* `aria-disabled` y no `disabled`: así no se pierde el foco al llegar al máximo. */}
      <button
        type="button"
        data-mas
        aria-label={`Agregar otro ${nombre}`}
        aria-disabled={lleno}
        onClick={() => !lleno && alCambiar(cantidad + 1)}
      />
    </div>
  )
}
