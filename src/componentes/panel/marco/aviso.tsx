'use client'
import { useState } from 'react'
import { deshacerCambio } from '@/entradas/panel/general'
import { Boton } from '../basicos/boton'
import { useGuardar } from '../estado/use-guardar'
import css from './aviso.module.css'
import { useAvisoActual, type Aviso } from './avisos'

/** El último cambio, con «Deshacer». Se queda hasta cerrarlo o hacer otro cambio. */
export function AvisoDelUltimoCambio() {
  const { aviso, cerrar } = useAvisoActual()
  const { guardar, ocupado, falla, olvidarFalla } = useGuardar(deshacerCambio, {
    refrescar: true,
    sePuedeDeshacer: false,
  })
  // Una falla solo se refiere al aviso que se intentó deshacer.
  const [intentado, setIntentado] = useState<Aviso>()
  const suFalla = intentado === aviso ? falla : undefined
  const cambioId = suFalla?.codigo === 'DESHACER_RECHAZADO' ? undefined : aviso?.cambioId

  return (
    <div className={aviso ? css.aviso : undefined}>
      <div role="status">{aviso && <p>{suFalla?.mensaje ?? aviso.texto}</p>}</div>
      {aviso && (
        <div className={css.botones}>
          {cambioId && (
            <Boton
              variante="texto"
              ocupado={ocupado && 'Deshaciendo…'}
              onClick={() => {
                setIntentado(aviso)
                guardar({ cambioId })
              }}
            >
              Deshacer
            </Boton>
          )}
          <Boton
            variante="texto"
            aria-label="Cerrar aviso"
            onClick={() => {
              olvidarFalla()
              cerrar()
            }}
          >
            Cerrar
          </Boton>
        </div>
      )}
    </div>
  )
}
