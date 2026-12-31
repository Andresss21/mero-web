import type { Metadata } from 'next'
import { Entrar } from '@/componentes/panel/acceso/entrar'

export const metadata: Metadata = { title: 'Iniciar sesión' }

export default function Pagina() {
  return (
    <>
      <h1>Administración de la página</h1>
      <Entrar />
    </>
  )
}
