'use client'
import { useState } from 'react'
import { encode } from 'uqr'
import { Boton } from '../basicos/boton'
import { Campo, Texto } from '../basicos/campo'
import { Mensaje } from '../basicos/mensaje'
import css from './acceso.module.css'
import { CampoCodigo } from './codigo'
import { Formulario } from './formulario'
import { cambiarDeSesion, pedir } from './pedir'

export function SegundoFactor() {
  const [alta, setAlta] = useState<{ uri: string; respaldo: string[] }>()

  if (!alta)
    return (
      <>
        <p>Es un segundo paso al iniciar sesión: un código que cambia cada 30 segundos en el celular.</p>
        <Formulario
          key="clave"
          boton="Continuar"
          enviar={async ({ clave }) => {
            const r = await pedir('/two-factor/enable', { password: clave })
            if (!r.datos) return r.mensaje
            setAlta({ uri: r.datos.totpURI!, respaldo: r.datos.backupCodes! })
          }}
        >
          <Campo etiqueta="Contraseña">
            <Texto name="clave" type="password" autoComplete="current-password" required />
          </Campo>
        </Formulario>
      </>
    )

  return (
    <div className={css.alta}>
      <h2>1. Escanear el código</h2>
      <p>Con una aplicación de códigos, como Google Authenticator.</p>
      <CodigoQr texto={alta.uri} />
      <Mensaje tono="nota">
        También se puede <a href={alta.uri}>abrir en este dispositivo</a> o escribir la clave:{' '}
        <span className={css.clave}>{new URL(alta.uri).searchParams.get('secret')}</span>
      </Mensaje>
      <h2>2. Guardar los códigos de respaldo</h2>
      <p>Sirven para entrar si se pierde el celular, una vez cada uno. No se vuelven a mostrar.</p>
      <Respaldo codigos={alta.respaldo} />
      <h2>3. Escribir el código</h2>
      <Formulario
        key="codigo"
        boton="Activar"
        enviar={async ({ codigo }) => {
          const r = await pedir('/two-factor/verify-totp', { code: codigo!.trim() })
          if (!r.datos) return r.mensaje
          cambiarDeSesion('/panel')
        }}
      >
        <CampoCodigo />
      </Formulario>
    </div>
  )
}

function Respaldo({ codigos }: { codigos: string[] }) {
  const [aviso, setAviso] = useState('')
  return (
    <div className={css.respaldo}>
      <ul>
        {codigos.map((codigo) => (
          <li key={codigo}>
            <code>{codigo}</code>
          </li>
        ))}
      </ul>
      <Boton
        variante="secundario"
        onClick={() =>
          navigator.clipboard.writeText(codigos.join('\n')).then(
            () => setAviso('Se copiaron. Conviene guardarlos en un lugar seguro.'),
            () => setAviso('No se pudieron copiar. Se pueden seleccionar y copiar a mano.'),
          )
        }
      >
        Copiar los códigos
      </Boton>
      <div role="status">{aviso && <Mensaje tono="nota">{aviso}</Mensaje>}</div>
    </div>
  )
}

function CodigoQr({ texto }: { texto: string }) {
  const { data, size } = encode(texto, { border: 2 })
  const trazo = data
    .flatMap((fila, y) => fila.map((lleno, x) => (lleno ? `M${x} ${y}h1v1h-1z` : '')))
    .join('')
  return (
    <svg
      className={css.qr}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label="Código QR del segundo factor"
      shapeRendering="crispEdges"
    >
      <rect width={size} height={size} fill="#fff" />
      <path d={trazo} fill="#000" />
    </svg>
  )
}
