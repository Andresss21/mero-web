import boton from '../comunes/boton.module.css'
import { BotonCerrar, Dialogo } from '../comunes/dialogo'
import { EnlaceInterno } from '../comunes/enlace-interno'
import { Mero } from '../comunes/mero'
import css from './cajon.module.css'

type Props = { abierto: boolean; alCerrar: () => void }

export const Cajon = ({ abierto, alCerrar }: Props) => (
  <Dialogo abierto={abierto} alCerrar={alCerrar} nombre="Tu caja" className={css.cajon}>
    <div className={css.hoja}>
      <div className={css.tapa}>
        <h2>Tu caja</h2>
        <BotonCerrar alCerrar={alCerrar} nombre="Cerrar la caja" />
      </div>
      <div className={css.vacia}>
        <Mero pose="c_triste" />
        <p>Todavía no hay nada aquí.</p>
        <EnlaceInterno className={boton.boton} href="/catalogo" onClick={alCerrar}>
          Ver el catálogo
        </EnlaceInterno>
      </div>
    </div>
  </Dialogo>
)
