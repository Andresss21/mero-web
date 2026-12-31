'use client'
import { useState } from 'react'
import { Boton } from '../basicos/boton'
import { Campo, Texto } from '../basicos/campo'
import { CampoCodigo } from './codigo'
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
        <Campo etiqueta="Correo">
          <Texto name="correo" type="email" autoComplete="username" required />
        </Campo>
        <Campo etiqueta="Contraseña">
          <Texto name="clave" type="password" autoComplete="current-password" required />
        </Campo>
      </Formulario>
    )

  // El campo del paso nuevo recibe el foco: el botón que lo tenía ya no está.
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
          <Campo etiqueta="Código de respaldo" ayuda="Cada uno sirve una sola vez.">
            <Texto name="codigo" autoComplete="off" autoFocus required />
          </Campo>
        ) : (
          <CampoCodigo autoFocus />
        )}
      </Formulario>
      <Boton variante="texto" onClick={() => setPaso(conRespaldo ? 'codigo' : 'respaldo')}>
        {conRespaldo ? 'Usar la aplicación' : 'Usar un código de respaldo'}
      </Boton>
    </>
  )
}
