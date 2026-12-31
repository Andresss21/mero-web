import { datosDeTarjeta, TarjetaCatalogo } from '@/compartido/componentes/tarjetas'
import type { CatalogoPublico, ProductoPublico } from '@/compartido/tipos/catalogo'
import { VISIBLES_POR_CATEGORIA } from '@/compartido/tipos/negocio'
import { BotonProducto } from '../caja/boton-producto'
import { deCategoria } from '../mensajes/mensajes'
import { Cotizar } from './cotizar'
import { Escena } from './escena'
import css from './estante.module.css'

type Props = {
  categoria: CatalogoPublico['categorias'][number]
  /** Todos los de la categoría. */
  productos: ProductoPublico[]
  ahora: number
  /** Es el único en pantalla: muestra todos sus productos. */
  unico: boolean
  /** El primero de la página. */
  primero: boolean
  alAbrir: () => void
}

export function Estante({ categoria: c, productos, ahora, unico, primero, alAbrir }: Props) {
  const visibles = unico ? productos : productos.slice(0, VISIBLES_POR_CATEGORIA)
  const ocultos = productos.length - visibles.length
  // Columnas que ocupa «cotizar» para completar la última fila, de cuatro columnas o de dos.
  const n = visibles.length
  const cotizar = {
    '--ancha': n < 3 ? 2 : n === 3 ? 1 : 4 - (n % 4),
    '--angosta': 2 - (n % 2),
  } as React.CSSProperties
  const nombre = c.nombre.charAt(0).toLowerCase() + c.nombre.slice(1)
  const abrir = (clase: string | undefined) => (
    <button type="button" className={`${css.abrir} ${clase}`} onClick={alAbrir}>
      <b>
        {ocultos ? 'Ver todo en' : 'Ver'} {nombre}
      </b>
      {ocultos > 0 && <em>{ocultos} más</em>}
    </button>
  )
  return (
    <section className={css.estante} aria-label={c.nombre} data-cantidad={n} data-unica={unico || undefined}>
      <header>
        <h2>{c.nombre}</h2>
        {!unico && productos.length > 0 && abrir(css.arriba)}
      </header>
      <div className={css.fila} data-parte="fila" style={cotizar}>
        <Escena categoriaId={c.id} primero={productos[0]} urgente={primero} />
        {visibles.map((p) => (
          <TarjetaCatalogo
            key={p.id}
            producto={datosDeTarjeta(p, 'chica')}
            ahora={ahora}
            accion={<BotonProducto producto={p} />}
          />
        ))}
        <Cotizar
          titulo={n ? '¿Otro modelo?' : 'Por ahora no hay nada aquí'}
          texto={n ? 'Se cotiza por WhatsApp.' : 'Decinos qué buscás y te lo cotizamos.'}
          mensaje={deCategoria(c.frase)}
          registro={{ via: 'otro_modelo', categoriaId: c.id }}
        />
      </div>
      {ocultos > 0 && abrir(css.abajo)}
    </section>
  )
}
