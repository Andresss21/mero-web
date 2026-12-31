import type { Metadata } from 'next'
import { Marco } from '@/componentes/publico/marco/marco'
import { obtenerCatalogo } from '@/lecturas/publica'

// Lo que muestra un enlace compartido, por ejemplo en WhatsApp.
const description = 'Componentes de PC por encargo en El Salvador. Pagás cuando los tenés en la mano.'
export const metadata: Metadata = {
  description,
  openGraph: { siteName: 'Mero', type: 'website', locale: 'es_SV', description },
}

export default async function PaginaPublica({ children }: { children: React.ReactNode }) {
  return <Marco catalogo={await obtenerCatalogo()}>{children}</Marco>
}
