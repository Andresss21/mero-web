'use client'
import { useRef, useState } from 'react'
import { Mero } from '../comunes/mero'
import { Saludo } from '../comunes/saludo'
import { useAnimacion } from '../movimiento/use-animacion'
import { armarPc } from './armar-pc'
import css from './pc.module.css'

const ARMADA = '/publico/inicio/prende.webp'

/**
 * La PC se arma, Mero le salta encima y se enciende. Los videos se piden solo si se van a ver. Sin
 * JavaScript, con movimiento reducido o si el video no arranca, se ve una imagen de la PC encendida.
 */
export function Pc() {
  const ref = useRef<HTMLDivElement>(null)
  const yaSeArmo = useRef(false)
  const [conImagen, setConImagen] = useState(false)

  useAnimacion(ref, ({ quieto, movil }) => {
    if (quieto) return
    return armarPc(ref.current!, {
      movil,
      yaSeArmo: yaSeArmo.current,
      alArmar: (conVideo) => {
        yaSeArmo.current = true
        setConImagen(!conVideo)
      },
    })
  })

  const video = (nombre: 'arma' | 'prende', className?: string) => (
    <video
      className={className}
      src={`/publico/inicio/${nombre}.mp4`}
      muted
      playsInline
      loop={nombre === 'prende'}
      preload="none"
      aria-hidden="true"
      data-parte={nombre}
    />
  )
  return (
    <div className={css.pc} ref={ref}>
      <picture>
        <source media="(prefers-reduced-motion: reduce), (scripting: none)" srcSet={ARMADA} />
        <img
          src={conImagen ? ARMADA : '/publico/inicio/arma.webp'}
          width={1280}
          height={720}
          alt=""
          fetchPriority="high"
        />
      </picture>
      {video('arma')}
      {video('prende', css.prende)}
      <div className={css.salto} data-parte="salto">
        <Mero pose="salto" />
      </div>
      <Saludo className={css.mero} />
    </div>
  )
}
