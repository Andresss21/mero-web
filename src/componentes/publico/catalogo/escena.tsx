import type { ProductoPublico } from '@/compartido/tipos/catalogo'
import { Mero } from '../comunes/mero'
import css from './escena.module.css'
import { escenas, rutaDeEscena } from './escenas'

type Props = { categoriaId: string; primero: ProductoPublico | undefined }

/** Decorativa. Sin escena propia muestra el primer producto o, si no hay, a Mero. */
export function Escena({ categoriaId, primero }: Props) {
  const escena = escenas[categoriaId]
  const foto = primero?.fotos[0]
  if (!escena)
    return (
      <div className={`${css.escena} ${css.generica}`} data-escena>
        {foto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={foto.grande} width={foto.ancho} height={foto.alto} alt="" loading="lazy" />
        ) : (
          <Mero pose="asoma" />
        )}
      </div>
    )
  const { arriba, abajo, izquierda, derecha } = escena.foco
  const estilo = {
    '--foco-alto': (abajo - arriba) / 100,
    // La imagen va centrada: cuenta el lado que más se aleja del centro.
    '--foco-ancho': Math.max(50 - izquierda, derecha - 50) / 50,
    '--foco-centro': (abajo + arriba) / 200,
  } as React.CSSProperties
  return (
    <div className={css.escena} style={estilo} data-escena>
      <div className={css.mesa}>
        {escena.capas.map((capa) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={capa} src={rutaDeEscena(capa)} width={1200} height={1100} alt="" loading="lazy" />
        ))}
      </div>
    </div>
  )
}
