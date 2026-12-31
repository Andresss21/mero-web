import { datosDeTarjeta, TarjetaCatalogo } from '@/compartido/componentes/tarjetas'
import type { ProductoPublico } from '@/compartido/tipos/catalogo'
import { BotonProducto } from '../caja/boton-producto'
import { deBusqueda } from '../mensajes/mensajes'
import { Cotizar } from './cotizar'
import css from './estante.module.css'

type Props = { productos: ProductoPublico[]; ahora: number; buscado: string }

/** Resultados de una búsqueda o de ordenar por precio: sin escenas. */
export const Lista = ({ productos, ahora, buscado }: Props) => (
  <div className={css.fila} data-parte="fila" data-vacia={!productos.length || undefined}>
    {productos.map((p) => (
      <TarjetaCatalogo
        key={p.id}
        producto={datosDeTarjeta(p, 'chica')}
        ahora={ahora}
        accion={<BotonProducto producto={p} />}
      />
    ))}
    <Cotizar
      titulo={productos.length ? '¿No aparece?' : 'Se consigue igual'}
      texto={
        productos.length
          ? 'Se cotiza por WhatsApp.'
          : 'No está en el catálogo de esta temporada, pero se cotiza por WhatsApp.'
      }
      mensaje={deBusqueda(buscado)}
      registro={{ via: 'otro_modelo', termino: buscado.slice(0, 200) || undefined }}
    />
  </div>
)
