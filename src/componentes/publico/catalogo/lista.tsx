import { datosDeTarjeta, TarjetaCatalogo } from '@/compartido/componentes/tarjetas'
import type { ProductoPublico } from '@/compartido/tipos/catalogo'
import { Cotizar } from './cotizar'
import css from './estante.module.css'

type Props = { productos: ProductoPublico[]; ahora: number; buscado: string }

/** Resultados de una búsqueda o de ordenar por precio: sin escenas. */
export const Lista = ({ productos, ahora, buscado }: Props) => (
  <div className={css.fila} data-vacia={!productos.length || undefined}>
    {productos.map((p) => (
      <TarjetaCatalogo key={p.id} producto={datosDeTarjeta(p, 'chica')} ahora={ahora} />
    ))}
    <Cotizar
      titulo={productos.length ? '¿No aparece?' : 'Se consigue igual'}
      texto={
        productos.length
          ? 'Se cotiza por WhatsApp.'
          : 'No está en el catálogo de esta temporada, pero se cotiza por WhatsApp.'
      }
      mensaje={
        buscado
          ? `Hola, Mero. Ando buscando: ${buscado}. ¿Lo consiguen?`
          : 'Hola, Mero. Ando buscando una pieza que no vi en el catálogo.'
      }
    />
  </div>
)
