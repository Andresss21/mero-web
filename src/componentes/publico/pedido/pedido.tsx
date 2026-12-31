'use client'
import { useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { dinero } from '@/compartido/funciones/dinero'
import { cambiarCantidad, prepararMensaje } from '../caja/almacen'
import { Cajon } from '../caja/cajon'
import { useCaja } from '../caja/use-caja'
import { useCatalogo } from '../catalogo/proveedor'
import boton from '../comunes/boton.module.css'
import { EnlaceWhatsapp } from '../comunes/enlace-whatsapp'
import { conCantidad, deCaja, saludoYCierre } from '../mensajes/mensajes'
import { aparecer } from '../movimiento/aparecer'
import { useAnimacion } from '../movimiento/use-animacion'
import { CajaFisica } from './caja-fisica'
import css from './pedido.module.css'

/** La caja con lo que se agregó y el mensaje de WhatsApp, que se va escribiendo solo. */
export function Pedido() {
  const { productos } = useCatalogo().catalogo
  const { renglones, vigentes, totalCentavos } = useCaja()
  const { saludo, cierre } = saludoYCierre(vigentes)
  const enCaja = vigentes.flatMap((r) => productos.find((p) => p.id === r.id) ?? [])

  const [abierto, setAbierto] = useState(false)
  // Al salir de la página, para que no siga abierto al volver.
  useLayoutEffect(() => () => setAbierto(false), [])

  const mensaje = useRef<HTMLDivElement>(null)
  const titulo = useRef<HTMLHeadingElement>(null)
  useAnimacion(mensaje, ({ quieto }) => {
    if (!quieto) aparecer(titulo.current!)
  })
  /** El renglón desaparece con el botón que tenía el foco. */
  const sacar = (id: string) => {
    flushSync(() => cambiarCantidad(id, 0))
    titulo.current!.focus({ preventScroll: true })
  }

  return (
    <section className={css.pedido} aria-label="Tu pedido">
      <CajaFisica productos={enCaja} />
      <div className={css.mensaje} ref={mensaje}>
        <h2 ref={titulo} tabIndex={-1}>
          Tu mensaje ya va escrito
        </h2>
        <div className={css.globo}>
          <p>{saludo}</p>
          <ul>
            {renglones.map((r) => (
              <li key={r.id}>
                <span>
                  {r.estado === 'retirado' ? `${r.nombre} ya no está en el catálogo` : conCantidad(r)}
                </span>
                <span>{r.estado !== 'retirado' && dinero(r.precioCentavos * r.cantidad)}</span>
                <button type="button" aria-label={`Sacar ${r.nombre}`} onClick={() => sacar(r.id)}>
                  Sacar
                </button>
              </li>
            ))}
          </ul>
          <p>{cierre}</p>
        </div>
        <div className={css.suma}>
          <b>{dinero(totalCentavos)}</b>
          {vigentes.length ? (
            <button
              type="button"
              className={boton.boton}
              aria-haspopup="dialog"
              onClick={() => {
                prepararMensaje()
                setAbierto(true)
              }}
            >
              Preparar el mensaje
            </button>
          ) : (
            <EnlaceWhatsapp className={boton.boton} mensaje={deCaja([], 0)} registro={{ via: 'contacto' }}>
              Abrir WhatsApp
            </EnlaceWhatsapp>
          )}
        </div>
        <p className={css.nota}>Aquí no se cobra nada. Precios hasta agotar existencias.</p>
      </div>
      <Cajon abierto={abierto} alCerrar={() => setAbierto(false)} enMensaje />
    </section>
  )
}
