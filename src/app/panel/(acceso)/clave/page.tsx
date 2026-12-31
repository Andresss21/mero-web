import type { Metadata } from 'next'
import { CrearClave } from '@/componentes/panel/acceso/crear-clave'

export const metadata: Metadata = { title: 'Crear contraseña' }

export default function Pagina() {
  return (
    <>
      <h1>Crear contraseña</h1>
      <CrearClave />
    </>
  )
}
