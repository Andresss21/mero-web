import type { ReactNode } from 'react'
import css from './mensaje.module.css'

export const Mensaje = ({ tono, children }: { tono: 'nota' | 'alerta'; children: ReactNode }) => (
  <p className={css[tono]}>{children}</p>
)
