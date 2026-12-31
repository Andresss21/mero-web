import { useRef } from 'react'
import type { ProductoPublico } from '@/compartido/tipos/catalogo'
import { Mero } from '../comunes/mero'
import { useAnimacion } from '../movimiento/use-animacion'
import { caer } from './caer'
import css from './escena.module.css'
import { escenas, rutaDeEscena, type Caida } from './escenas'

type Props = {
  categoriaId: string
  primero: ProductoPublico | undefined
  /** Está arriba en la página: su fondo se pide antes que el resto. */
  urgente?: boolean
}

const CAIDA_GENERICA: Caida[] = [{ y: -115, giro: -8 }]

/**
 * Decorativa. Se arma cada vez que entra en pantalla, o al tocarla. Sin escena propia cae el primer
 * producto o, si no hay, Mero.
 */
export function Escena({ categoriaId, primero, urgente }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const escena = escenas[categoriaId]
  const foto = primero?.fotos[0]

  useAnimacion(ref, ({ quieto }) => {
    if (quieto) return
    const panel = ref.current!
    const caida = caer(panel, escena?.piezas ?? CAIDA_GENERICA)
    let aLaVista = false
    const armar = async () => {
      // Si una imagen falla, las demás caen igual.
      await Promise.allSettled([...panel.querySelectorAll('img')].map((i) => i.decode()))
      if (aLaVista) caida.invalidate().restart()
    }
    const vigia = new IntersectionObserver(
      (cambios) => {
        const entra = cambios.at(-1)!.isIntersecting
        if (entra === aLaVista) return
        aLaVista = entra
        if (entra) void armar()
      },
      { threshold: 0.45 },
    )
    vigia.observe(panel)
    panel.addEventListener('click', armar)
    return () => {
      aLaVista = false
      vigia.disconnect()
      panel.removeEventListener('click', armar)
    }
  })

  if (!escena)
    return (
      <div className={`${css.escena} ${css.generica}`} data-escena ref={ref}>
        <div className={css.capas}>
          <div className={css.capas} data-parte="capas">
            <div className={css.capas} data-parte="pieza">
              {foto ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={foto.grande} width={foto.ancho} height={foto.alto} alt="" loading="lazy" />
              ) : (
                <Mero pose="asoma" />
              )}
            </div>
          </div>
        </div>
      </div>
    )

  const { base, piezas, final } = escena
  const { arriba, abajo, izquierda, derecha } = escena.foco
  const estilo = {
    '--foco-alto': (abajo - arriba) / 100,
    // La imagen va centrada: cuenta el lado que más se aleja del centro.
    '--foco-ancho': Math.max(50 - izquierda, derecha - 50) / 50,
    '--foco-centro': (abajo + arriba) / 200,
  } as React.CSSProperties
  const capa = (parte: 'base' | 'pieza' | 'final', archivo: string) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={archivo}
      className={[parte !== 'pieza' && css.fija, final && parte !== 'final' && css.suelta]
        .filter(Boolean)
        .join(' ')}
      src={rutaDeEscena(archivo)}
      width={1200}
      height={1100}
      alt=""
      {...(urgente && parte === 'base' ? { fetchPriority: 'high' } : { loading: 'lazy' })}
      data-parte={parte}
    />
  )
  return (
    <div className={css.escena} style={estilo} data-escena ref={ref}>
      <div className={css.mesa}>
        <div className={css.capas} data-parte="capas">
          {capa('base', base)}
          {piezas.map((p) => capa('pieza', p.archivo))}
          {final && capa('final', final)}
        </div>
      </div>
    </div>
  )
}
