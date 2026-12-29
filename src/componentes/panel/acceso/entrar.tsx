'use client'
import { useState } from 'react'
import { Formulario } from './formulario'
import { cambiarDeSesion, pedir } from './pedir'

export function Entrar() {
  const [paso, setPaso] = useState<'clave' | 'codigo' | 'respaldo'>('clave')

  if (paso === 'clave')
    return (
      <Formulario
        key="clave"
        boton="Iniciar sesión"
        enviar={async ({ correo, clave }) => {
          const r = await pedir('/sign-in/email', { email: correo, password: clave })
          if (!r.datos) return r.mensaje
          if (r.datos.twoFactorRedirect) setPaso('codigo')
          else cambiarDeSesion('/panel')
        }}
      >
        <label>
          Correo <input name="correo" type="email" autoComplete="username" required />
        </label>
        <label>
          Contraseña <input name="clave" type="password" autoComplete="current-password" required />
        </label>
      </Formulario>
    )

  const conRespaldo = paso === 'respaldo'
  return (
    <>
      <Formulario
        key={paso}
        boton="Continuar"
        enviar={async ({ codigo }) => {
          const ruta = conRespaldo ? '/two-factor/verify-backup-code' : '/two-factor/verify-totp'
          const r = await pedir(ruta, { code: codigo!.trim() })
          if (!r.datos) return r.mensaje
          cambiarDeSesion('/panel')
        }}
      >
        {conRespaldo ? (
          <label>
            Código de respaldo <input name="codigo" autoComplete="off" required />
          </label>
        ) : (
          <label>
            Código de la aplicación{' '}
            <input
              name="codigo"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\s*\d{6}\s*"
              required
            />
          </label>
        )}
      </Formulario>
      <button type="button" onClick={() => setPaso(conRespaldo ? 'codigo' : 'respaldo')}>
        {conRespaldo ? 'Usar la aplicación' : 'Usar un código de respaldo'}
      </button>
    </>
  )
}
