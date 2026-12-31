'use client'
import { Boton } from '@/componentes/panel/basicos/boton'
import { Vacio } from '@/componentes/panel/basicos/vacio'

/** Si una pantalla falla, el menú sigue en su lugar. */
export default function ErrorDePantalla({ retry }: { retry: () => void }) {
  return (
    <Vacio titulo="No se pudo cargar" texto="Se puede intentar de nuevo o entrar a otra sección.">
      <Boton onClick={retry}>Intentar de nuevo</Boton>
    </Vacio>
  )
}
