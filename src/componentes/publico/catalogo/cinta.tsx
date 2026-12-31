import { useEffect, useRef } from 'react'
import type { CatalogoPublico } from '@/compartido/tipos/catalogo'
import { Mero } from '../comunes/mero'
import { seguirFoco } from '../movimiento/seguir-foco'
import css from './cinta.module.css'
import { escenas, rutaDeEscena } from './escenas'

type Props = { catalogo: CatalogoPublico; elegida: string; alElegir: (id: string) => void }

export function Cinta({ catalogo: { categorias, productos }, elegida, alElegir }: Props) {
  const rieles = useRef<HTMLDivElement>(null)
  // Deja la elegida a la vista, al centro. Solo mueve la cinta, no la página.
  useEffect(() => {
    const boton = rieles.current!.querySelector<HTMLElement>('[aria-pressed=true]')!
    rieles.current!.scrollTo({
      left: boton.offsetLeft - (rieles.current!.clientWidth - boton.offsetWidth) / 2,
    })
  }, [elegida])

  useEffect(() => seguirFoco(rieles.current!), [])

  const opcion = (id: string, nombre: string, cantidad: number, imagen: React.ReactNode) => (
    <button key={id} type="button" aria-pressed={id === elegida} onClick={() => alElegir(id)}>
      {imagen}
      <span>{nombre}</span>
      <small>{cantidad}</small>
    </button>
  )
  return (
    <div className={css.cinta}>
      <div className={css.rieles} ref={rieles} role="group" aria-label="Categorías">
        {opcion('', 'Todo', productos.length, <Mero pose="c_alegre" />)}
        {categorias.map((c) => {
          const miniatura = escenas[c.id]?.miniatura
          return opcion(
            c.id,
            c.nombreCorto,
            productos.filter((p) => p.categoriaId === c.id).length,
            miniatura ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={rutaDeEscena(miniatura)} width={200} height={160} alt="" />
            ) : (
              <Mero pose="c_alegre" />
            ),
          )
        })}
      </div>
    </div>
  )
}
