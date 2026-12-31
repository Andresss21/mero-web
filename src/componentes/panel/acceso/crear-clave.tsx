'use client'
import { useState } from 'react'
import { CLAVE_MAXIMA, CLAVE_MINIMA } from '@/compartido/tipos/negocio'
import { Enlace } from '../basicos/boton'
import { Campo, Texto } from '../basicos/campo'
import { Formulario } from './formulario'
import { pedir } from './pedir'

/** El código de la invitación viene después de `#`, que el navegador no envía al servidor. */
export function CrearClave() {
  const [lista, setLista] = useState(false)
  if (lista)
    return (
      <>
        <p role="status">La contraseña quedó guardada.</p>
        <Enlace href="/panel/entrar" variante="principal">
          Iniciar sesión
        </Enlace>
      </>
    )

  const nueva = {
    type: 'password',
    autoComplete: 'new-password',
    minLength: CLAVE_MINIMA,
    maxLength: CLAVE_MAXIMA,
    required: true,
  }
  return (
    <Formulario
      boton="Guardar contraseña"
      enviar={async ({ clave, repetida }) => {
        if (clave !== repetida) return 'Las contraseñas no son iguales.'
        const r = await pedir('/reset-password', { token: location.hash.slice(1), newPassword: clave })
        if (!r.datos) return r.mensaje
        history.replaceState(null, '', location.pathname)
        setLista(true)
      }}
    >
      <Campo etiqueta="Contraseña" ayuda={`De ${CLAVE_MINIMA} caracteres o más.`}>
        <Texto name="clave" {...nueva} />
      </Campo>
      <Campo etiqueta="Repetir la contraseña">
        <Texto name="repetida" {...nueva} />
      </Campo>
    </Formulario>
  )
}
