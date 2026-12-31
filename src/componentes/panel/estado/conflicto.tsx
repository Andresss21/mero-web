'use client'
import { Boton } from '../basicos/boton'
import { Dialogo } from '../basicos/dialogo'
import type { Borrador } from './use-borrador'
import type { useGuardar } from './use-guardar'

/** Cuando otra persona guardó primero. Dice qué cambió y deja escoger; no guarda nada. */
export function Conflicto<T extends object>(p: {
  borrador: Borrador<T>
  guardado: Pick<ReturnType<typeof useGuardar>, 'falla' | 'olvidarFalla'>
  /** Una frase por cada campo distinto: «El precio pasó de $279.95 a $289.95». */
  describir: (antes: T, despues: T) => string[]
}) {
  const { ajeno, seguir, reiniciar } = p.borrador
  if (p.guardado.falla?.codigo !== 'CONFLICTO' || !ajeno) return null
  const escoger = (hacer: () => void) => () => {
    hacer()
    p.guardado.olvidarFalla()
  }
  return (
    <Dialogo titulo="Otra persona guardó primero" alCerrar={escoger(seguir)}>
      <ul>
        {p.describir(ajeno.antes, ajeno.despues).map((frase) => (
          <li key={frase}>{frase}</li>
        ))}
      </ul>
      <p>Al seguir, se conserva lo escrito y se toma lo demás. Falta guardar.</p>
      <div>
        <Boton onClick={escoger(seguir)}>Seguir con lo escrito</Boton>
        <Boton variante="secundario" onClick={escoger(reiniciar)}>
          Descartar lo escrito
        </Boton>
      </div>
    </Dialogo>
  )
}
