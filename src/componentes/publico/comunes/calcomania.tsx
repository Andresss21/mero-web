'use client'
import { useRef } from 'react'
import { useAnimacion } from '../movimiento/use-animacion'
import css from './calcomania.module.css'
import { Mero, POSES, type Pose } from './mero'
import { pegar } from './pegar'

type Props = {
  pose: Pose
  /** Hacia dónde se pega, en grados. */
  angulo: number
  /** Da la posición y el alto. */
  className: string | undefined
}

/** Mero en una calcomanía que se pega la primera vez que se ve. */
export function Calcomania({ pose, angulo, className }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const yaSePego = useRef(false)

  useAnimacion(ref, ({ quieto }) => {
    if (quieto || yaSePego.current) return
    const [imagen, lienzo] = ref.current!.children as unknown as [HTMLImageElement, HTMLCanvasElement]
    imagen.style.opacity = '0'
    let efecto: gsap.core.Tween | undefined
    let vigente = true
    const mostrar = () => {
      efecto?.kill()
      lienzo.width = 0
      imagen.style.opacity = ''
    }
    const vigia = new IntersectionObserver(
      async (cambios) => {
        if (!cambios.at(-1)!.isIntersecting) return
        vigia.disconnect()
        yaSePego.current = true
        try {
          await imagen.decode()
          if (vigente) efecto = pegar(imagen, lienzo, angulo, mostrar)
        } catch {
          mostrar()
        }
      },
      { threshold: 0.35 },
    )
    vigia.observe(ref.current!)
    return () => {
      vigente = false
      vigia.disconnect()
      mostrar()
    }
  })

  return (
    <div
      className={`${css.calcomania} ${className}`}
      style={{ aspectRatio: POSES[pose].join('/') }}
      ref={ref}
    >
      <Mero pose={pose} />
      <canvas width={0} height={0} aria-hidden="true" />
    </div>
  )
}
