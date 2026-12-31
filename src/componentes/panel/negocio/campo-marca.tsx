'use client'
import { useId } from 'react'
import { LARGO } from '@/compartido/tipos/negocio'
import { Campo, Texto } from '../basicos/campo'
import { usePanel } from '../marco/panel'
import { buscarMarca } from './marca'

/** Sugiere las marcas que hay. Si se escribe otra, dice que se va a crear. */
export function CampoMarca(p: { valor: string; alCambiar: (texto: string) => void; error?: string }) {
  const lista = useId()
  const { marcas } = usePanel().datos
  const existente = buscarMarca(p.valor, marcas)
  const ayuda = !p.valor.trim()
    ? 'Opcional.'
    : !existente
      ? `Se creará la marca ${p.valor.trim()}.`
      : existente.activa
        ? `Se usará ${existente.nombre}.`
        : `${existente.nombre} está retirada; se usará igual.`
  return (
    <Campo etiqueta="Marca" ayuda={ayuda} error={p.error}>
      <Texto
        list={lista}
        autoComplete="off"
        maxLength={LARGO.marca}
        value={p.valor}
        onChange={(e) => p.alCambiar(e.target.value)}
      />
      <datalist id={lista}>
        {marcas
          .filter((m) => m.activa)
          .map((m) => (
            <option key={m.id} value={m.nombre} />
          ))}
      </datalist>
    </Campo>
  )
}
