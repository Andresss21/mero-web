'use client'
import { fechaLocal } from '@/compartido/funciones/fechas'
import { Campo, Texto } from '../basicos/campo'
import { usePanel } from '../marco/panel'

/** `AAAA-MM-DDTHH:mm` en hora de El Salvador, o vacío. */
export const CampoFecha = (p: {
  etiqueta: string
  valor: string
  alCambiar: (valor: string) => void
  error?: string
}) => {
  const { ahora } = usePanel()
  return (
    <Campo etiqueta={p.etiqueta} ayuda="Hora de El Salvador." error={p.error}>
      <Texto
        type="datetime-local"
        min={fechaLocal(new Date(ahora))}
        value={p.valor}
        onChange={(e) => p.alCambiar(e.target.value)}
      />
    </Campo>
  )
}
