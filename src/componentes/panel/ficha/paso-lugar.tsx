'use client'
import { PUESTOS } from '@/compartido/tipos/negocio'
import { Interruptor } from '../basicos/interruptor'
import { Mensaje } from '../basicos/mensaje'
import { usePanel } from '../marco/panel'
import type { Paso } from './borrador'
import css from './ficha.module.css'

export function PasoLugar({
  id,
  b,
  cambiar,
  alDestacar,
}: Paso & { id: string | null; alDestacar: () => void }) {
  const { portada, productos } = usePanel().datos
  const ocupante = (puesto: number) => {
    const otro = portada[puesto - 1]
    return otro && otro !== id ? productos.find((p) => p.id === otro) : undefined
  }
  const reemplazado = b.puesto && ocupante(b.puesto)

  return (
    <>
      <h2>¿Dónde aparece?</h2>
      <Interruptor
        etiqueta="En catálogo"
        nota="Apagado, conserva sus datos y no aparece en la página."
        activo={b.enCatalogo}
        alCambiar={(enCatalogo) => cambiar({ enCatalogo, ...(!enCatalogo && { puesto: null }) })}
      />
      <div className={css.bloque} role="group" aria-label="Destacado en la portada">
        <div>
          <h3>Destacado en la portada</h3>
          <Mensaje tono="nota">
            Al escoger un puesto, el producto lo ocupa. Al escogerlo otra vez, queda libre.
          </Mensaje>
        </div>
        <div className={css.puestos}>
          {PUESTOS.map((puesto) => {
            const aqui = b.puesto === puesto
            const otro = ocupante(puesto)
            const foto = aqui ? b.foto : otro?.foto
            return (
              <button
                key={puesto}
                type="button"
                className={css.puesto}
                aria-pressed={aqui}
                aria-label={`Puesto ${puesto}${aqui ? '' : otro ? `, reemplaza a ${otro.nombre}` : ', libre'}`}
                onClick={() => {
                  cambiar(aqui ? { puesto: null } : { puesto, enCatalogo: true })
                  if (!aqui) alDestacar()
                }}
              >
                <span>{puesto}</span>
                {/* eslint-disable-next-line @next/next/no-img-element -- ya viene en dos tamaños y en WebP */}
                {foto && <img src={foto.chica} alt="" />}
              </button>
            )
          })}
        </div>
        <div role="status">
          {reemplazado && (
            <Mensaje tono="nota">Reemplaza a {reemplazado.nombre}, que sigue en el catálogo.</Mensaje>
          )}
        </div>
      </div>
    </>
  )
}
