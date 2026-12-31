'use client'
import { usePathname } from 'next/navigation'
import { useState, useSyncExternalStore } from 'react'
import { Logo } from '@/compartido/componentes/logo'
import { Cajon } from '../caja/cajon'
import { useCaja } from '../caja/use-caja'
import { EnlaceInterno } from '../comunes/enlace-interno'
import css from './encabezado.module.css'
import { Menu } from './menu'
import { SECCIONES } from './secciones'

const alBajar = (avisar: () => void) => {
  addEventListener('scroll', avisar, { passive: true })
  return () => removeEventListener('scroll', avisar)
}
const yaBajo = () => scrollY > innerHeight * 0.12

export function Encabezado() {
  const bajo = useSyncExternalStore(alBajar, yaBajo, () => false)
  const ruta = usePathname()
  const { unidades } = useCaja()
  // Se recuerda dónde se abrió: al cambiar de página, también con «atrás», queda cerrado.
  const [abierto, setAbierto] = useState<{ cual: 'menu' | 'caja'; ruta: string } | null>(null)
  const cerrar = () => setAbierto(null)
  const estaAbierto = (cual: 'menu' | 'caja') => abierto?.cual === cual && abierto.ruta === ruta

  return (
    <>
      <EnlaceInterno className={css.salto} href="#contenido">
        Saltar al contenido
      </EnlaceInterno>
      <header className={css.encabezado} data-bajo={bajo}>
        <EnlaceInterno className={css.marca} href="/" aria-label="Mero, inicio">
          <Logo />
        </EnlaceInterno>
        <nav aria-label="Principal">
          {SECCIONES.filter((s) => s.arriba).map((s) => (
            <EnlaceInterno key={s.href} href={s.href}>
              {s.nombre}
            </EnlaceInterno>
          ))}
        </nav>
      </header>
      <div className={css.mando} data-bajo={bajo}>
        <button
          type="button"
          className={css.caja}
          aria-haspopup="dialog"
          aria-label={`Tu caja, ${unidades} ${unidades === 1 ? 'producto' : 'productos'}`}
          data-caja
          onClick={() => setAbierto({ cual: 'caja', ruta })}
        >
          Tu caja <b>{unidades}</b>
        </button>
        <button
          type="button"
          className={css.abrirMenu}
          aria-haspopup="dialog"
          aria-label="Abrir el menú"
          onClick={() => setAbierto({ cual: 'menu', ruta })}
        >
          <i />
          <i />
        </button>
      </div>
      <Menu abierto={estaAbierto('menu')} alCerrar={cerrar} />
      <Cajon abierto={estaAbierto('caja')} alCerrar={cerrar} />
    </>
  )
}
