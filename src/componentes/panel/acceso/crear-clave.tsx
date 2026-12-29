'use client'
import { useState } from 'react'
import { CLAVE_MAXIMA, CLAVE_MINIMA } from '@/compartido/tipos/negocio'
import { Formulario } from './formulario'
import { pedir } from './pedir'

/** El código de la invitación viene después de `#`, que el navegador no envía al servidor. */
export function CrearClave() {
  const [lista, setLista] = useState(false)
  if (lista)
    return (
      <p>
        La contraseña quedó guardada. <a href="/panel/entrar">Iniciar sesión</a>
      </p>
    )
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
      {(['clave', 'repetida'] as const).map((nombre) => (
        <label key={nombre}>
          {nombre === 'clave' ? `Contraseña, de ${CLAVE_MINIMA} caracteres o más` : 'Repetir la contraseña'}{' '}
          <input
            name={nombre}
            type="password"
            autoComplete="new-password"
            minLength={CLAVE_MINIMA}
            maxLength={CLAVE_MAXIMA}
            required
          />
        </label>
      ))}
    </Formulario>
  )
}
