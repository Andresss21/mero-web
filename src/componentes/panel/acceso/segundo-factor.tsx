'use client'
import { useState } from 'react'
import { encode } from 'uqr'
import { Formulario } from './formulario'
import { cambiarDeSesion, pedir } from './pedir'

export function SegundoFactor() {
  const [alta, setAlta] = useState<{ uri: string; respaldo: string[] }>()

  if (!alta)
    return (
      <Formulario
        key="clave"
        boton="Continuar"
        enviar={async ({ clave }) => {
          const r = await pedir('/two-factor/enable', { password: clave })
          if (!r.datos) return r.mensaje
          setAlta({ uri: r.datos.totpURI!, respaldo: r.datos.backupCodes! })
        }}
      >
        <label>
          Contraseña <input name="clave" type="password" autoComplete="current-password" required />
        </label>
      </Formulario>
    )

  return (
    <>
      <p>Hace falta escanear este código con una aplicación de códigos, como Google Authenticator.</p>
      <CodigoQr texto={alta.uri} />
      <p>
        También se puede <a href={alta.uri}>abrir en este dispositivo</a> o escribir la clave:{' '}
        <code>{new URL(alta.uri).searchParams.get('secret')}</code>
      </p>
      <p>
        Códigos de respaldo. Cada uno sirve una vez si se pierde el celular. No se vuelven a mostrar, así que
        conviene guardarlos ahora:
      </p>
      <ul>
        {alta.respaldo.map((codigo) => (
          <li key={codigo}>
            <code>{codigo}</code>
          </li>
        ))}
      </ul>
      <Formulario
        key="codigo"
        boton="Activar"
        enviar={async ({ codigo }) => {
          const r = await pedir('/two-factor/verify-totp', { code: codigo!.trim() })
          if (!r.datos) return r.mensaje
          cambiarDeSesion('/panel')
        }}
      >
        <label>
          Código que muestra la aplicación{' '}
          <input
            name="codigo"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\s*\d{6}\s*"
            required
          />
        </label>
      </Formulario>
    </>
  )
}

function CodigoQr({ texto }: { texto: string }) {
  const { data, size } = encode(texto, { border: 2 })
  const trazo = data
    .flatMap((fila, y) => fila.map((lleno, x) => (lleno ? `M${x} ${y}h1v1h-1z` : '')))
    .join('')
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      width={220}
      height={220}
      role="img"
      aria-label="Código QR del segundo factor"
      shapeRendering="crispEdges"
    >
      <rect width={size} height={size} fill="#fff" />
      <path d={trazo} fill="#000" />
    </svg>
  )
}
