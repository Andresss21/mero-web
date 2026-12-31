import { dinero, partesDeDinero } from '../funciones/dinero'
import { precioVigente } from '../funciones/precio-vigente'
import type { ProductoPublico } from '../tipos/catalogo'
import { GIROS } from '../tipos/negocio'
import css from './tarjetas.module.css'

export type DatosDeTarjeta = Pick<
  ProductoPublico,
  'nombre' | 'descripcion' | 'precioCentavos' | 'descuento' | 'color' | 'puesto'
> & {
  /** `null` mientras se crea un producto en el dashboard. */
  foto: { src: string; ancho: number; alto: number } | null
}

type Props = {
  producto: DatosDeTarjeta
  /** En milisegundos. Viene de `useAhora`. */
  ahora: number
  /** `vista` no cambia con el tamaño de la pantalla. Va dentro de `MarcoVista`. */
  modo?: 'pagina' | 'vista'
  /** El botón. Sin él se dibuja uno de muestra. */
  accion?: React.ReactNode
}

/** Lo que muestran las tarjetas. En catálogo basta la foto chica. */
export const datosDeTarjeta = (p: ProductoPublico, tamano: 'grande' | 'chica'): DatosDeTarjeta => {
  const foto = p.fotos[0]
  return { ...p, foto: foto ? { src: foto[tamano], ancho: foto.ancho, alto: foto.alto } : null }
}

export function TarjetaCatalogo({ producto: p, ahora, modo = 'pagina', accion }: Props) {
  return (
    <article className={`${css.tarjeta} ${css.catalogo} ${css[modo]}`}>
      <Precio producto={p} ahora={ahora} />
      <div className={css.hueco}>
        <Foto producto={p} />
      </div>
      <h3>{p.nombre}</h3>
      <p>{p.descripcion}</p>
      {accion ?? <BotonDeMuestra />}
    </article>
  )
}

export function TarjetaDestacado({ producto: p, ahora, modo = 'pagina', accion }: Props) {
  const estilo = {
    background: `var(--fondo-${p.color})`,
    '--giro': `${GIROS[p.puesto ?? 1]}deg`,
  } as React.CSSProperties
  return (
    <article className={`${css.tarjeta} ${css.destacado} ${css[modo]}`} style={estilo}>
      <Precio producto={p} ahora={ahora} />
      <div className={css.hueco}>
        <Foto producto={p} />
      </div>
      <div className={css.ficha}>
        <h3>{p.nombre}</h3>
        <p>{p.descripcion}</p>
        <div className={css.accion}>{accion ?? <BotonDeMuestra />}</div>
      </div>
    </article>
  )
}

function Precio({ producto: p, ahora }: { producto: DatosDeTarjeta; ahora: number }) {
  const { finalCentavos, descuentoCentavos } = precioVigente(p.precioCentavos, p.descuento, ahora)
  const partes = partesDeDinero(finalCentavos)
  return (
    <div className={css.cabecera}>
      <div className={css.precio} data-pieza="precio">
        <span aria-hidden="true">
          {partes.entero}
          <sup>{partes.centavos}</sup>
        </span>
        <span className={css.oculto}>{dinero(finalCentavos)}</span>
      </div>
      {descuentoCentavos !== null && (
        <div className={css.rebaja}>
          <em>
            <span className={css.oculto}>Descuento: </span>-{dinero(descuentoCentavos)}
          </em>
          <span>
            <span className={css.antes}>Antes </span>
            <s>{dinero(p.precioCentavos)}</s>
          </span>
        </div>
      )}
    </div>
  )
}

const Foto = ({ producto: { foto, nombre } }: { producto: DatosDeTarjeta }) =>
  foto && (
    // Ya viene en dos tamaños y en WebP: pasarla por el optimizador gastaría el cupo del plan gratuito.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={css.foto}
      data-pieza="foto"
      src={foto.src}
      width={foto.ancho}
      height={foto.alto}
      alt={nombre}
      loading="lazy"
    />
  )

const BotonDeMuestra = () => (
  <span className={css.boton} aria-hidden="true">
    Agregar<span> a la caja</span>
  </span>
)
