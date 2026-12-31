import { useEffect, useRef, useState } from 'react'
import { dinero } from '@/compartido/funciones/dinero'
import boton from '../comunes/boton.module.css'
import { BotonCerrar, Dialogo } from '../comunes/dialogo'
import { EnlaceInterno } from '../comunes/enlace-interno'
import { Mero } from '../comunes/mero'
import { prepararMensaje } from './almacen'
import css from './cajon.module.css'
import { MensajeListo } from './mensaje-listo'
import { RenglonDeCaja } from './renglon-de-caja'
import { useCaja } from './use-caja'

type Props = {
  abierto: boolean
  alCerrar: () => void
  /** Abre en el mensaje ya preparado, en vez de en las piezas. */
  enMensaje?: boolean
}

/** El contenido se monta al abrir: así siempre empieza por el mismo paso. */
export const Cajon = ({ abierto, alCerrar, enMensaje = false }: Props) => (
  <Dialogo abierto={abierto} alCerrar={alCerrar} nombre="Tu caja" className={css.cajon}>
    {abierto && <Contenido alCerrar={alCerrar} empezarPreparado={enMensaje} />}
  </Dialogo>
)

function Contenido({ alCerrar, empezarPreparado }: { alCerrar: () => void; empezarPreparado: boolean }) {
  const { renglones, vigentes, totalCentavos, envio } = useCaja()
  const [preparado, setPreparado] = useState(empezarPreparado)
  // Si todo lo que había se retiró mientras se preparaba, no queda mensaje que enviar.
  const enMensaje = preparado && vigentes.length > 0 && envio !== null
  const titulo = useRef<HTMLHeadingElement>(null)
  const enfocarTitulo = () => titulo.current?.focus({ preventScroll: true })

  // El botón que cambió de paso ya no está: el foco va al título del nuevo.
  const anterior = useRef(enMensaje)
  useEffect(() => {
    if (anterior.current !== enMensaje) enfocarTitulo()
    anterior.current = enMensaje
  }, [enMensaje])

  const cerrar = <BotonCerrar alCerrar={alCerrar} nombre="Cerrar la caja" />

  if (enMensaje)
    return (
      <div className={css.hoja}>
        <div className={css.tapa}>
          <button type="button" className={css.volver} onClick={() => setPreparado(false)}>
            Volver a la caja
          </button>
          {cerrar}
        </div>
        <h2 className={css.listo} ref={titulo} tabIndex={-1}>
          Así llega el mensaje
        </h2>
        <MensajeListo renglones={renglones} vigentes={vigentes} totalCentavos={totalCentavos} envio={envio} />
      </div>
    )

  return (
    <div className={css.hoja}>
      <div className={css.tapa}>
        <h2 ref={titulo} tabIndex={-1}>
          Tu caja
        </h2>
        {cerrar}
      </div>
      {renglones.length > 0 ? (
        <ul className={css.renglones}>
          {renglones.map((r) => (
            <RenglonDeCaja key={r.id} renglon={r} alSacar={enfocarTitulo} />
          ))}
        </ul>
      ) : (
        <div className={css.vacia}>
          <Mero pose="c_triste" />
          <p>Todavía no hay nada aquí.</p>
          <EnlaceInterno className={boton.boton} href="/catalogo" onClick={alCerrar}>
            Ver el catálogo
          </EnlaceInterno>
        </div>
      )}
      {vigentes.length > 0 && (
        <div className={css.pago}>
          <p className={css.suma}>
            <span>Total</span>
            <b>{dinero(totalCentavos)}</b>
          </p>
          <button
            type="button"
            className={`${boton.boton} ${css.ancho}`}
            onClick={() => {
              prepararMensaje()
              setPreparado(true)
            }}
          >
            Preparar el mensaje
          </button>
          <p className={css.nota}>Aquí no se cobra nada. Se paga al recibir.</p>
        </div>
      )}
    </div>
  )
}
