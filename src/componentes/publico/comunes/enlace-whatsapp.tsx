'use client'
import { crearCodigo } from '@/compartido/funciones/codigo'
import { enlaceWhatsapp } from '@/compartido/funciones/whatsapp'
import { conCodigo } from '../mensajes/mensajes'
import { nuevoId, registrar, type DatosDeConsulta } from '../mensajes/registrar'

type Props = {
  mensaje: string
  registro: DatosDeConsulta
  /** Un código ya mostrado. Sin él, se crea uno en cada clic. */
  envio?: { id: string; codigo: string }
  alAbrir?: () => void
  className?: string
  children: React.ReactNode
}

/**
 * Un enlace normal: abre WhatsApp aunque falle todo lo demás. No espera nada antes de abrir, porque el
 * navegador bloquearía la ventana.
 */
export const EnlaceWhatsapp = ({ mensaje, registro, envio, alAbrir, className, children }: Props) => (
  <a
    className={className}
    href={enlaceWhatsapp(envio ? conCodigo(mensaje, envio.codigo) : mensaje)}
    target="_blank"
    rel="noopener"
    onClick={(e) => {
      const { id, codigo } = envio ?? { id: nuevoId(), codigo: crearCodigo() }
      e.currentTarget.href = enlaceWhatsapp(conCodigo(mensaje, codigo))
      registrar({ tipo: 'consulta', id, codigo, ...registro })
      alAbrir?.()
    }}
  >
    {children}
  </a>
)
