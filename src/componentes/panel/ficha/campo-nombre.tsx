'use client'
import { LARGO } from '@/compartido/tipos/negocio'
import { Campo, Texto } from '../basicos/campo'
import type { Paso } from './borrador'

/** Está en dos pasos: con la foto se sabe qué producto es, y con los datos se corrige. */
export const CampoNombre = ({ b, cambiar, error }: Paso) => (
  <Campo etiqueta="Nombre" error={error('nombre')}>
    <Texto
      placeholder="Marca y modelo"
      maxLength={LARGO.producto}
      value={b.nombre}
      onChange={(e) => cambiar({ nombre: e.target.value })}
    />
  </Campo>
)
