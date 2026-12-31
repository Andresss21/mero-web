'use client'
import { useRef } from 'react'
import { Titulo } from '../comunes/titulo'
import { BotonPausa } from '../movimiento/boton-pausa'
import { useAnimacion } from '../movimiento/use-animacion'
import { moverCamion } from './mover-camion'
import css from './ruta.module.css'

const PARADAS = [
  ['Escribís', 'El modelo exacto, una foto o «algo para jugar». Contesta gente que sabe de compus.'],
  ['Se consigue', 'Directo del distribuidor más grande del país, en quince días o menos según la pieza.'],
  ['Llega y ahí pagás', 'En persona, donde te quede bien. Efectivo, tarjeta o transferencia.'],
] as const

/** Cómo llega un pedido. Sin animación, el camión está en la última parada. */
export function Ruta() {
  const ref = useRef<HTMLElement>(null)
  useAnimacion(ref, ({ quieto }) => (quieto ? undefined : moverCamion(ref.current!)))
  return (
    <section className={css.ruta} id="ruta" aria-label="Cómo llega" ref={ref}>
      <Titulo>Del chat a tu casa</Titulo>
      <div className={css.pista}>
        <div
          className={css.mapa}
          data-parte="mapa"
          role="img"
          aria-label="Mero viaja sobre un camión: sale de un chat de WhatsApp, pasa por la bodega del distribuidor y llega a una casa"
        >
          <Capa archivo="fondo" />
          <div className={css.camion} data-parte="camion">
            <Capa archivo="camion" />
            {[0, 1].map((i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={i}
                className={css.rueda}
                data-parte="rueda"
                src="/publico/ruta/rueda.webp"
                width={78}
                height={78}
                alt=""
                loading="lazy"
              />
            ))}
          </div>
          <Capa archivo="frente" />
        </div>
        <BotonPausa className={css.pausa} />
      </div>
      <ol className={css.paradas}>
        {PARADAS.map(([titulo, texto]) => (
          <li key={titulo}>
            <h3>{titulo}</h3>
            <p>{texto}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}

const Capa = ({ archivo }: { archivo: 'fondo' | 'camion' | 'frente' }) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img src={`/publico/ruta/${archivo}.webp`} width={3000} height={1000} alt="" loading="lazy" />
)
