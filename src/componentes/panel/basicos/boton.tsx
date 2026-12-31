import Link from 'next/link'
import type { ComponentProps } from 'react'
import css from './boton.module.css'

type Variante = 'principal' | 'secundario' | 'texto'

const clase = (variante: Variante) => `${css.boton} ${css[variante]}`

/** Con `ocupado` muestra ese texto y no admite otro clic. Conserva el foco, que `disabled` perdería. */
export function Boton({
  variante = 'principal',
  ocupado,
  children,
  onClick,
  ...resto
}: Omit<ComponentProps<'button'>, 'className'> & { variante?: Variante; ocupado?: string | false }) {
  return (
    <button
      type="button"
      {...resto}
      className={clase(variante)}
      aria-disabled={ocupado ? true : undefined}
      onClick={ocupado ? (e) => e.preventDefault() : onClick}
    >
      {ocupado || children}
    </button>
  )
}

export const Enlace = ({
  variante = 'texto',
  ...resto
}: Omit<ComponentProps<typeof Link>, 'className'> & { variante?: Variante }) => (
  <Link {...resto} className={clase(variante)} />
)
