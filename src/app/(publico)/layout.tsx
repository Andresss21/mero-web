import { Encabezado } from '@/componentes/publico/marco/encabezado'
import { Pie } from '@/componentes/publico/marco/pie'
import { ScrollSuave } from '@/componentes/publico/movimiento/scroll-suave'
import { obtenerCatalogo } from '@/lecturas/publica'
import './publico.css'

// El marco queda montado al pasar de una página a otra. El contenido va en un solo <main>
// porque Next.js conserva oculta la página anterior y un id repetido llevaría a ella.
export default async function MarcoPublico({ children }: { children: React.ReactNode }) {
  const { categorias, generadoEn } = await obtenerCatalogo()
  return (
    <div className="publico">
      <ScrollSuave />
      <Encabezado categorias={categorias} />
      <main id="contenido" tabIndex={-1}>
        {children}
      </main>
      <Pie anio={generadoEn.slice(0, 4)} />
    </div>
  )
}
