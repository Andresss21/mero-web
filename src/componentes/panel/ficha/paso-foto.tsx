'use client'
import { CampoFoto } from '../foto/campo-foto'
import type { Paso } from './borrador'
import { CampoNombre } from './campo-nombre'

export const PasoFoto = (p: Paso) => (
  <>
    <h2>¿Qué producto es?</h2>
    <CampoFoto foto={p.b.foto} alCambiar={(foto) => p.cambiar({ foto })} error={p.error('foto')} />
    <CampoNombre {...p} />
  </>
)
