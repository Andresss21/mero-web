import type { CatalogoPublico } from '@/compartido/tipos/catalogo'
import { ProveedorCatalogo } from '../catalogo/proveedor'
import { ScrollSuave } from '../movimiento/scroll-suave'
import { Encabezado } from './encabezado'
import { Pie } from './pie'
import { Telon } from './telon'
import './publico.css'

/** Lo que rodea a todas las páginas públicas. Queda montado al pasar de una a otra. */
export const Marco = ({ catalogo, children }: { catalogo: CatalogoPublico; children: React.ReactNode }) => (
  <div className="publico">
    <ScrollSuave />
    <ProveedorCatalogo catalogo={catalogo}>
      <Encabezado />
      {/* Va aquí y no en cada página: Next.js conserva oculta la anterior, y el id se repetiría. */}
      <main id="contenido">{children}</main>
      <Pie anio={catalogo.generadoEn.slice(0, 4)} />
    </ProveedorCatalogo>
    <Telon />
  </div>
)
