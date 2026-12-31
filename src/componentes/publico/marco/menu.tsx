import { useCatalogo } from '../catalogo/proveedor'
import { BotonCerrar, Dialogo } from '../comunes/dialogo'
import { EnlaceInterno } from '../comunes/enlace-interno'
import { Mero } from '../comunes/mero'
import css from './menu.module.css'
import { SECCIONES } from './secciones'

type Props = { abierto: boolean; alCerrar: () => void }

export const Menu = ({ abierto, alCerrar }: Props) => (
  <Dialogo abierto={abierto} alCerrar={alCerrar} nombre="Menú" className={css.menu}>
    <div className={css.cerrar}>
      <BotonCerrar alCerrar={alCerrar} nombre="Cerrar el menú" />
    </div>
    <nav className={css.secciones} aria-label="Secciones">
      {SECCIONES.map((s) => (
        <EnlaceInterno key={s.href} href={s.href} onClick={alCerrar}>
          {s.nombre}
        </EnlaceInterno>
      ))}
      <EnlaceInterno href="#contacto" onClick={alCerrar}>
        Contacto
      </EnlaceInterno>
    </nav>
    <nav className={css.categorias} aria-label="Categorías">
      {useCatalogo().catalogo.categorias.map((c) => (
        <EnlaceInterno key={c.id} href={`/catalogo#${c.id}`} onClick={alCerrar}>
          {c.nombre}
        </EnlaceInterno>
      ))}
    </nav>
    <Mero pose="asoma" className={css.mero} />
  </Dialogo>
)
