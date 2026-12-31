'use client'
import { Campo, Texto } from '../basicos/campo'
import { leerImporte } from '../estado/leer-importe'

/** Guarda el texto tal como se escribe; `leerImporte` lo convierte. */
export const CampoDinero = (p: {
  etiqueta: string
  unidad?: '$' | '%'
  valor: string
  alCambiar: (texto: string) => void
  ayuda?: string
  error?: string
}) => {
  const seEntiende = p.valor.trim() === '' || leerImporte(p.valor) !== null
  return (
    <Campo
      etiqueta={`${p.etiqueta} (${p.unidad ?? '$'})`}
      ayuda={p.ayuda}
      error={seEntiende ? p.error : `Se escribe solo el número, como ${p.unidad === '%' ? '12.5' : '89.95'}.`}
    >
      <Texto
        inputMode="decimal"
        autoComplete="off"
        value={p.valor}
        onChange={(e) => p.alCambiar(e.target.value)}
      />
    </Campo>
  )
}
