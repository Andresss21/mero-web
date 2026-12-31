'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { createContext, Suspense, use, useEffect, useRef, useState, type ReactNode } from 'react'
import { Logo } from '@/compartido/componentes/logo'
import type { Permiso } from '@/compartido/tipos/permisos'
import { Enlace } from '../basicos/boton'
import { Dialogo } from '../basicos/dialogo'
import { Icono } from '../basicos/icono'
import css from './marco.module.css'
import { AvisoDelUltimoCambio } from './aviso'
import { ProveedorDeAvisos } from './avisos'
import { ProveedorDeSalida, useSalida } from './salida'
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
export const Marco = ({ children }: { children: ReactNode }) => (
  <ProveedorDeSalida>
    <ProveedorDeAvisos>
      <Armazon>{children}</Armazon>
    </ProveedorDeAvisos>
  </ProveedorDeSalida>
)

function Armazon({ children }: { children: ReactNode }) {
  const [permisos, setPermisos] = useState<Permiso[]>()
  const [abierta, setAbierta] = useState(false)
  const columna = useRef<HTMLDivElement>(null)
  const pie = useRef<HTMLDivElement>(null)
  // Una barra de acción fija se apoya encima del pie, que crece cuando hay un aviso.
  useEffect(() => {
    const medir = new ResizeObserver(() =>
      columna.current?.style.setProperty('--pie', `${pie.current?.offsetHeight ?? 0}px`),
    )
    medir.observe(pie.current!)
    return () => medir.disconnect()
  }, [])
  const secciones = SECCIONES.filter((s) => !permisos || s.permisos.every((p) => permisos.includes(p)))
  const [alFinal, principales] = [secciones.filter((s) => s.alFinal), secciones.filter((s) => !s.alFinal)]
  const cerrar = () => setAbierta(false)
  const puedeAgregar = !permisos || permisos.includes('catalogo:escribir')

  return (
    <div className={css.marco}>
      <a className={css.saltar} href="#contenido">
        Ir al contenido
      </a>
      <aside className={css.menu}>
        <Inicio />
        {puedeAgregar && <Agregar />}
        <nav aria-label="Principal">
          <Enlaces secciones={principales} />
        </nav>
        <nav className={css.final} aria-label="Cuenta">
          <Enlaces secciones={alFinal} />
          <Salir />
        </nav>
      </aside>

      <div className={css.columna} ref={columna}>
        <main id="contenido" tabIndex={-1} className={css.contenido}>
          <Permitir value={setPermisos}>{children}</Permitir>
        </main>

        <div className={css.pie} ref={pie}>
          <AvisoDelUltimoCambio />
          <nav className={css.barra} aria-label="Principal">
            <Enlaces secciones={secciones.filter((s) => s.enBarra)} cortos />
            <button
              type="button"
              className={css.item}
              aria-haspopup="dialog"
              onClick={() => setAbierta(true)}
            >
              <Icono nombre="menu" />
              Menú
            </button>
          </nav>
        </div>
      </div>

      {abierta && (
        <Dialogo titulo="Menú" cabecera={<Logo />} alCerrar={cerrar}>
          {puedeAgregar && (
            <div className={css.agregar}>
              <Agregar alIr={cerrar} />
            </div>
          )}
          <nav className={css.hoja} aria-label="Todas las secciones">
            <Enlaces secciones={[...principales, ...alFinal]} alIr={cerrar} />
            <Salir />
          </nav>
        </Dialogo>
      )}
    </div>
  )
}

function Inicio() {
  const { alNavegar } = useSalida()
  return (
    <Link className={css.logo} href="/panel" aria-label="Mero, ir a Inicio" onNavigate={alNavegar('/panel')}>
      <Logo />
    </Link>
  )
}

const AGREGAR = '/panel/producto/nuevo'
function Agregar({ alIr }: { alIr?: () => void }) {
  const { alNavegar } = useSalida()
  return (
    <Enlace variante="principal" href={AGREGAR} onClick={alIr} onNavigate={alNavegar(AGREGAR)}>
      Agregar producto
    </Enlace>
  )
}

type PropsDeEnlaces = { secciones: typeof SECCIONES; alIr?: () => void; cortos?: boolean }

/** En una ruta con parámetro, la dirección llega después: mientras tanto ninguna sección está marcada. */
const Enlaces = (p: PropsDeEnlaces) => (
  <Suspense fallback={<Lista {...p} />}>
    <EnlacesConActual {...p} />
  </Suspense>
)
const EnlacesConActual = (p: PropsDeEnlaces) => <Lista {...p} actual={usePathname()} />

function Lista({ secciones, alIr, cortos, actual }: PropsDeEnlaces & { actual?: string }) {
  const { alNavegar } = useSalida()
  return secciones.map((s) => (
    <Link
      key={s.ruta}
      href={s.ruta}
      className={css.item}
      aria-current={actual && estaEn(s.ruta, actual) ? 'page' : undefined}
      onClick={alIr}
      onNavigate={alNavegar(s.ruta)}
    >
      <Icono nombre={s.icono} />
      {(cortos && s.corto) || s.nombre}
    </Link>
  ))
}
