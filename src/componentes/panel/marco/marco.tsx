'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { createContext, use, useEffect, useState, type ReactNode } from 'react'
import { Logo } from '@/compartido/componentes/logo'
import type { Permiso } from '@/compartido/tipos/permisos'
import { Dialogo } from '../basicos/dialogo'
import { Icono } from '../basicos/icono'
import css from './marco.module.css'
import { Salir } from './salir'
import { estaEn, SECCIONES } from './secciones'

const Permitir = createContext<(permisos: Permiso[]) => void>(() => {})

/** Avisa al marco qué secciones mostrar, cuando el contenido ya sabe quién entró. */
export function Permisos({ valor }: { valor: Permiso[] }) {
  const permitir = use(Permitir)
  useEffect(() => permitir(valor), [permitir, valor])
  return null
}

/**
 * Menú lateral en computadora; barra inferior y hoja en celular. Queda fuera de lo que espera a la base:
 * si se reemplazara al terminar la carga, se perdería lo que se tocó mientras tanto.
 */
export function Marco({ children }: { children: ReactNode }) {
  const [permisos, setPermisos] = useState<Permiso[]>()
  const [abierta, setAbierta] = useState(false)
  const secciones = SECCIONES.filter((s) => !permisos || permisos.includes(s.permiso))
  const cerrar = () => setAbierta(false)

  return (
    <div className={css.marco}>
      <a className={css.saltar} href="#contenido">
        Ir al contenido
      </a>
      <aside className={css.menu}>
        <Link className={css.logo} href="/panel" aria-label="Mero, ir a Inicio">
          <Logo />
        </Link>
        <nav aria-label="Principal">
          <Enlaces secciones={secciones} />
        </nav>
        <div className={css.final}>
          <Salir />
        </div>
      </aside>

      <main id="contenido" tabIndex={-1} className={css.contenido}>
        <Permitir value={setPermisos}>{children}</Permitir>
      </main>

      <nav className={css.barra} aria-label="Principal">
        <Enlaces secciones={secciones.filter((s) => s.enBarra)} />
        <button type="button" className={css.item} aria-haspopup="dialog" onClick={() => setAbierta(true)}>
          <Icono nombre="menu" />
          Menú
        </button>
      </nav>

      {abierta && (
        <Dialogo titulo="Menú" cabecera={<Logo />} alCerrar={cerrar}>
          <nav className={css.hoja} aria-label="Todas las secciones">
            <Enlaces secciones={secciones} alIr={cerrar} />
            <Salir />
          </nav>
        </Dialogo>
      )}
    </div>
  )
}

function Enlaces({ secciones, alIr }: { secciones: typeof SECCIONES; alIr?: () => void }) {
  const actual = usePathname()
  return secciones.map((s) => (
    <Link
      key={s.ruta}
      href={s.ruta}
      className={css.item}
      aria-current={estaEn(s.ruta, actual) ? 'page' : undefined}
      onClick={alIr}
    >
      <Icono nombre={s.icono} />
      {s.nombre}
    </Link>
  ))
}
