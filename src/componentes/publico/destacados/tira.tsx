'use client'
import { useRef } from 'react'
import { datosDeTarjeta, TarjetaDestacado } from '@/compartido/componentes/tarjetas'
import { BotonProducto } from '../caja/boton-producto'
import { rutaDeEscena } from '../catalogo/escenas'
import { useCatalogo } from '../catalogo/proveedor'
import boton from '../comunes/boton.module.css'
import { Calcomania } from '../comunes/calcomania'
import { EnlaceInterno } from '../comunes/enlace-interno'
import { useAnimacion } from '../movimiento/use-animacion'
import { moverTira } from './mover-tira'
import css from './tira.module.css'

/**
 * Los destacados, de lado. En computadora la tira queda fija y avanza con el scroll; en celulares, con
 * movimiento reducido o sin JavaScript se desliza. Sin destacados queda solo el paso al catálogo.
 */
export function TiraDestacados() {
  const ref = useRef<HTMLElement>(null)
  const { catalogo, ahora } = useCatalogo()
  const destacados = catalogo.productos.filter((p) => p.puesto !== null).sort((a, b) => a.puesto! - b.puesto!)
  useAnimacion(ref, (condiciones) => moverTira(ref.current!, condiciones))

  return (
    <section
      className={css.destacados}
      id="destacados"
      aria-label="Destacados de temporada"
      style={{ '--productos': destacados.length } as React.CSSProperties}
      ref={ref}
    >
      <div className={css.ventana}>
        <div className={css.tira} data-parte="tira">
          {destacados.length > 0 && (
            <div className={`${css.panel} ${css.apertura}`}>
              <h2>Catálogo de temporada</h2>
              <p>Estos son los destacados, escogidos por precio y rendimiento. El catálogo va rotando.</p>
              <Calcomania className={css.calcomania} pose="presenta" angulo={205} />
            </div>
          )}
          {destacados.map((p) => (
            <TarjetaDestacado
              key={p.id}
              producto={datosDeTarjeta(p, 'grande')}
              ahora={ahora}
              accion={<BotonProducto producto={p} amplio />}
            />
          ))}
          <EnlaceInterno className={`${css.panel} ${css.cierre}`} href="/catalogo">
            <h2>Todos nuestros productos</h2>
            <span className={boton.boton}>Ver el catálogo</span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={rutaDeEscena('gpu_fin')} width={1200} height={1100} alt="" loading="lazy" />
          </EnlaceInterno>
        </div>
      </div>
    </section>
  )
}
