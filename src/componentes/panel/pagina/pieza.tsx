import type { ReactNode } from 'react'
import { Icono } from '../basicos/icono'
import { EnlaceDelPanel } from '../marco/enlace-del-panel'
import css from './pagina.module.css'

/** Una tarjeta de la página que abre la ficha de su producto. */
export const Pieza = (p: { id: string; nombre: string; seArrastra: boolean; children: ReactNode }) => (
  <div className={css.pieza} draggable={p.seArrastra}>
    {p.children}
    <EnlaceDelPanel
      className={css.tapa}
      href={`/panel/producto/${p.id}`}
      aria-label={`Editar ${p.nombre}`}
      // Para que se arrastre la tarjeta y no la dirección del enlace.
      draggable={false}
    />
  </div>
)

/** La alternativa a arrastrar: sirve con mouse, dedo y teclado. */
export function Mover(p: { nombre: string; lugar: number; total: number; mover: (a: number) => void }) {
  const boton = (texto: string, icono: 'volver' | 'avanzar', a: number) => {
    const noHay = a < 0 || a >= p.total
    return (
      <button
        type="button"
        className={css.flecha}
        aria-label={`${texto}: ${p.nombre}`}
        // `disabled` perdería el foco al llegar a la orilla.
        aria-disabled={noHay || undefined}
        onClick={() => p.mover(a)}
      >
        <Icono nombre={icono} />
      </button>
    )
  }
  return (
    <span className={css.flechas}>
      {boton('Mover antes', 'volver', p.lugar - 1)}
      {boton('Mover después', 'avanzar', p.lugar + 1)}
    </span>
  )
}
