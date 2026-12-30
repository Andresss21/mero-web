import { dinero } from '@/compartido/funciones/dinero'
import { precioVigente } from '@/compartido/funciones/precio-vigente'
import { obtenerCatalogo } from '@/lecturas/publica'

// Provisional: muestra que el catálogo llega. La reemplaza la página de verdad.
export default async function Inicio() {
  const { productos, generadoEn } = await obtenerCatalogo()
  const ahora = Date.parse(generadoEn)
  return (
    <main>
      <h1>Mero</h1>
      <ul>
        {productos.map((p) => (
          <li key={p.id}>
            {p.nombre}: {dinero(precioVigente(p.precioCentavos, p.descuento, ahora).finalCentavos)}
          </li>
        ))}
      </ul>
    </main>
  )
}
