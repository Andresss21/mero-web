import type { ReactNode } from 'react'
import css from './mensaje.module.css'

export const Mensaje = ({ tono, children }: { tono: 'nota' | 'alerta'; children: ReactNode }) => (
  <p className={css[tono]}>{children}</p>
)

/** Se dibuja siempre, aunque esté vacía: así se anuncia lo que aparezca. */
export const Alerta = ({ children }: { children?: ReactNode }) => (
  <div role="alert">{children && <Mensaje tono="alerta">{children}</Mensaje>}</div>
)
