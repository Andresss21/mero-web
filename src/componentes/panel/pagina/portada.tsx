'use client'
import { useState } from 'react'
import type { Puesto } from '@/compartido/tipos/negocio'
import { guardarPortada } from '@/entradas/panel/productos'
import { Boton } from '../basicos/boton'
import { Alerta } from '../basicos/mensaje'
import { conConflicto } from '../estado/con-conflicto'
import { useOrden } from '../estado/use-orden'
import { usePanel } from '../marco/panel'
import { VistaDeProducto } from '../negocio/vista-de-producto'
import { EscogerDestacado } from './escoger-destacado'
import css from './pagina.module.css'
import { Mover, Pieza } from './pieza'
import { useArrastre } from './use-arrastre'

/** Los cinco destacados. Cada cambio se guarda al instante. */
export function Portada() {
  const { datos, puede } = usePanel()
  const { lista, falla, poner, mover } = useOrden(datos.portada, guardarPortada)
  const arrastre = useArrastre(mover)
  const [escogiendo, setEscogiendo] = useState<number | null>(null)
  const editable = puede('portada:escribir')

  return (
    <>
      <ol className={css.puestos}>
        {lista.map((id, i) => {
          const producto = datos.productos.find((p) => p.id === id)
          return (
            <li key={id ?? `libre-${i}`} {...arrastre(i)}>
              {producto ? (
                <Pieza id={producto.id} nombre={producto.nombre} seArrastra={editable}>
                  <VistaDeProducto producto={producto} vista="destacado" puesto={(i + 1) as Puesto} />
                </Pieza>
              ) : (
                <button
                  type="button"
                  className={css.libre}
                  disabled={!editable}
                  aria-label={`Escoger producto para el puesto ${i + 1}`}
                  onClick={() => setEscogiendo(i)}
                >
                  Escoger producto
                </button>
              )}
              <p className={css.nombre}>
                {i + 1}. {producto?.nombre ?? 'Libre'}
              </p>
              {producto && editable && (
                <div className={css.pie}>
                  <Mover nombre={producto.nombre} lugar={i} total={lista.length} mover={(a) => mover(i, a)} />
                  <Boton
                    variante="texto"
                    aria-label={`Cambiar el puesto ${i + 1}`}
                    onClick={() => setEscogiendo(i)}
                  >
                    Cambiar
                  </Boton>
                </div>
              )}
            </li>
          )
        })}
      </ol>
      <Alerta>{conConflicto(falla)}</Alerta>
      {escogiendo !== null && (
        <EscogerDestacado
          puesto={escogiendo + 1}
          portada={lista}
          alEscoger={(id) => poner(lista.with(escogiendo, id))}
          alCerrar={() => setEscogiendo(null)}
        />
      )}
    </>
  )
}
