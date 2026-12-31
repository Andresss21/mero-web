import { Marco } from '@/componentes/publico/marco/marco'
import { obtenerCatalogo } from '@/lecturas/publica'

export default async function PaginaPublica({ children }: { children: React.ReactNode }) {
  return <Marco catalogo={await obtenerCatalogo()}>{children}</Marco>
}
