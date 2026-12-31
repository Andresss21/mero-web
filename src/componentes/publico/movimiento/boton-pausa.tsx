'use client'
import css from './boton-pausa.module.css'
import { pausar, usePausa } from './pausa'

/** Va en cada sección con un bucle. Cualquiera detiene o reanuda todos. */
export function BotonPausa({ className }: { className: string | undefined }) {
  const enPausa = usePausa()
  return (
    <button
      type="button"
      className={`${css.pausa} ${className}`}
      aria-label={enPausa ? 'Reanudar el movimiento' : 'Pausar el movimiento'}
      data-en-pausa={enPausa}
      onClick={() => pausar(!enPausa)}
    />
  )
}
