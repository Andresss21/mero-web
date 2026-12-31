'use client'
import { useId, useRef, useState } from 'react'
import type { ProductoDelPanel } from '@/compartido/tipos/panel'
import { Boton } from '../basicos/boton'
import { Icono } from '../basicos/icono'
import { Alerta, Mensaje } from '../basicos/mensaje'
import css from './campo-foto.module.css'
import { conLaOtra, prepararFoto, type FotoLocal } from './foto-local'

export type Foto = NonNullable<ProductoDelPanel['foto']> | FotoLocal

const EXPLICACION: Record<FotoLocal['estado'], string> = {
  limpia: 'La foto ya venía sin fondo.',
  quitada: 'Se quitó el fondo. Conviene revisar los bordes.',
  entera: 'No se pudo separar el fondo. La foto se usará como está; un PNG sin fondo se ve mejor.',
  original: 'Se usará la foto original, con su fondo.',
}

/** Prepara la foto sin subirla: eso pasa al guardar. */
export function CampoFoto(p: { foto: Foto | null; alCambiar: (foto: Foto) => void; error?: string }) {
  const { foto } = p
  const ayuda = useId()
  const [preparando, setPreparando] = useState(false)
  const [ilegible, setIlegible] = useState(false)
  const ultima = useRef(0)

  const escoger = async (archivo: File) => {
    const esta = ++ultima.current
    setPreparando(true)
    setIlegible(false)
    const nueva = await prepararFoto(archivo).catch(() => null)
    // Si mientras tanto se escogió otra, gana la última.
    if (esta !== ultima.current) return
    setPreparando(false)
    if (nueva) p.alCambiar(nueva)
    else setIlegible(true)
  }

  const local = foto?.id === null ? foto : null
  return (
    <div className={css.campo}>
      <label className={css.escoger}>
        <span className={css.muestra}>
          {foto ? (
            // eslint-disable-next-line @next/next/no-img-element -- ya viene en su tamaño, o aún no se sube
            <img src={foto.chica} alt="Foto actual" />
          ) : (
            <Icono nombre="subir" />
          )}
        </span>
        <span>
          <span className={css.accion}>{foto ? 'Cambiar la foto' : 'Subir foto'}</span>
          <span id={ayuda} className={css.ayuda}>
            El fondo claro se quita solo. Tamaño recomendado: 1000 px o más por lado.
          </span>
        </span>
        <input
          type="file"
          aria-label={foto ? 'Cambiar la foto' : 'Subir foto'}
          aria-describedby={ayuda}
          aria-invalid={p.error ? true : undefined}
          // Con esta lista, un iPhone convierte sus fotos a JPG.
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            const [archivo] = e.target.files ?? []
            // Para que escoger el mismo archivo otra vez también cuente.
            e.target.value = ''
            if (archivo) void escoger(archivo)
          }}
        />
      </label>
      <div role="status">
        {(preparando || local) && (
          <Mensaje tono="nota">{preparando ? 'Preparando la foto…' : EXPLICACION[local!.estado]}</Mensaje>
        )}
      </div>
      {local?.otra && !preparando && (
        <Boton variante="texto" onClick={() => p.alCambiar(conLaOtra(local))}>
          {local.estado === 'original' ? 'Usar la foto sin fondo' : 'Usar la foto original'}
        </Boton>
      )}
      <Alerta>{ilegible ? 'No se pudo abrir la foto. Se admiten JPG, PNG y WebP.' : p.error}</Alerta>
    </div>
  )
}
