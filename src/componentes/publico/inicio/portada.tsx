import boton from '../comunes/boton.module.css'
import { EnlaceInterno } from '../comunes/enlace-interno'
import { BotonPausa } from '../movimiento/boton-pausa'
import { Pc } from './pc'
import css from './portada.module.css'

const TITULO = ['Todo lo que', 'tu PC necesita', 'está en Mero']

export const Portada = () => (
  <section className={css.portada} aria-label="Mero, componentes de PC por encargo">
    <Pc />
    <div className={css.lema}>
      <h1>
        {TITULO.map((renglon) => (
          <span key={renglon}>
            <i>{renglon} </i>
          </span>
        ))}
      </h1>
      <div className={css.intro}>
        <p>Componentes por encargo en El Salvador. Pagás cuando los tenés en la mano.</p>
        <div className={css.enlaces}>
          <EnlaceInterno className={boton.boton} href="/catalogo">
            Ver el catálogo
          </EnlaceInterno>
          <EnlaceInterno className={css.enlace} href="/#destacados">
            Destacados
          </EnlaceInterno>
        </div>
      </div>
    </div>
    <BotonPausa className={css.pausa} />
  </section>
)
