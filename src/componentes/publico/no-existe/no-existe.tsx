import boton from '../comunes/boton.module.css'
import { EnlaceInterno } from '../comunes/enlace-interno'
import { Mero } from '../comunes/mero'
import css from './no-existe.module.css'

export const NoExiste = () => (
  <section className={css.seccion}>
    <div>
      <h1>Esta página no existe</h1>
      <p>Puede que el enlace esté mal escrito o que ya no se use. En el catálogo está todo lo que hay.</p>
      <EnlaceInterno className={boton.boton} href="/catalogo">
        Ver el catálogo
      </EnlaceInterno>
    </div>
    <Mero pose="c_triste" />
  </section>
)
