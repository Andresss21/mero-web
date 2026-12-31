import { ProveedorCatalogo } from '@/componentes/publico/catalogo/proveedor'
import { Encabezado } from '@/componentes/publico/marco/encabezado'
import { Pie } from '@/componentes/publico/marco/pie'
import { ScrollSuave } from '@/componentes/publico/movimiento/scroll-suave'
import { obtenerCatalogo } from '@/lecturas/publica'
import './publico.css'

// El marco queda montado al pasar de una página a otra. El contenido va en un solo <main>
// porque Next.js conserva oculta la página anterior y un id repetido llevaría a ella.
export default async function MarcoPublico({ children }: { children: React.ReactNode }) {
  const catalogo = await obtenerCatalogo()
  return (
    <div className="publico">
      <ScrollSuave />
      <ProveedorCatalogo catalogo={catalogo}>
        <Encabezado />
        <main id="contenido">{children}</main>
        <Pie anio={catalogo.generadoEn.slice(0, 4)} />
      </ProveedorCatalogo>
    </div>
  )
}
