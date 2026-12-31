import { Adelanto } from '@/componentes/publico/adelanto/adelanto'
import { TiraDestacados } from '@/componentes/publico/destacados/tira'
import { Portada } from '@/componentes/publico/inicio/portada'
import { Pedido } from '@/componentes/publico/pedido/pedido'
import css from './provisional.module.css'

const Inicio = () => (
  <>
    <Portada />
    <TiraDestacados />
    <Pedido />
    <Adelanto />
    {/* Provisional: cada una de estas secciones llega en su propia entrega. */}
    <section className={css.seccion} id="ruta">
      <h2>Del chat a tu casa</h2>
    </section>
    <section className={css.seccion} id="presupuesto">
      <h2>Presupuesto</h2>
    </section>
    <section className={css.seccion} id="preguntas">
      <h2>Lo que siempre preguntan</h2>
    </section>
  </>
)
export default Inicio
