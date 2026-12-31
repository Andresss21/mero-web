import { dinero } from '@/compartido/funciones/dinero'
import { Mensaje } from '../basicos/mensaje'
import css from './resumen-de-precio.module.css'

/** El precio y de dónde sale. */
export const ResumenDePrecio = (p: { titulo: string; cuenta: string; centavos: number | null }) => (
  <div className={css.resumen}>
    <div>
      <p className={css.titulo}>{p.titulo}</p>
      <Mensaje tono="nota">{p.cuenta}</Mensaje>
    </div>
    <strong className={css.precio}>{p.centavos === null ? 'Sin precio' : dinero(p.centavos)}</strong>
  </div>
)
