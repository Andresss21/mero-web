import { PruebaDeCambio } from '@/componentes/panel/prueba-de-cambio'
import { obtenerPanel } from '@/entradas/panel/general'

// Provisional: prueba el camino completo, del panel a la página. La reemplaza el dashboard.
export default async function Panel() {
  const r = await obtenerPanel()
  return (
    <main>
      <h1>Panel</h1>
      {r.ok ? <PruebaDeCambio productos={r.datos.productos} /> : <p>{r.mensaje}</p>}
    </main>
  )
}
