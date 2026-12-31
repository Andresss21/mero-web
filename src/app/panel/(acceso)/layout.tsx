import { Logo } from '@/compartido/componentes/logo'
import css from './acceso.module.css'

export default function MarcoDeAcceso({ children }: { children: React.ReactNode }) {
  return (
    <main className={css.fondo}>
      <div className={css.tarjeta}>
        <Logo />
        {children}
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element -- archivo fijo, ya en su tamaño */}
      <img className={css.gato} src="/panel/gato-entrar.webp" width={480} height={566} alt="" />
    </main>
  )
}
