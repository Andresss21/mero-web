'use client'
import { LARGO } from '@/compartido/tipos/negocio'
import { Campo, Desplegable, Texto, TextoLargo } from '../basicos/campo'
import { usePanel } from '../marco/panel'
import { CampoMarca } from '../negocio/campo-marca'
import type { Paso } from './borrador'
import css from './ficha.module.css'

export function PasoDatos({ b, cambiar, error }: Paso) {
  const { categorias, inventarioActivo } = usePanel().datos

  const cambiarCategoria = (categoriaId: string) => {
    const ancho = (id: string) => categorias.find((c) => c.id === id)?.anchoCajaInicial
    // El tamaño en la caja sigue a la categoría mientras nadie lo haya ajustado.
    const sinAjustar = !b.categoriaId || b.anchoCaja === ancho(b.categoriaId)
    cambiar({ categoriaId, ...(sinAjustar && { anchoCaja: ancho(categoriaId) ?? b.anchoCaja }) })
  }

  return (
    <>
      <h2>¿Cómo se describe?</h2>
      <Campo etiqueta="Nombre" error={error('nombre')}>
        <Texto
          placeholder="Marca y modelo"
          maxLength={LARGO.producto}
          value={b.nombre}
          onChange={(e) => cambiar({ nombre: e.target.value })}
        />
      </Campo>
      <div className={css.dos}>
        <CampoMarca valor={b.marca} alCambiar={(marca) => cambiar({ marca })} error={error('marca')} />
        <Campo etiqueta="Categoría" error={error('categoriaId')}>
          <Desplegable value={b.categoriaId} onChange={(e) => cambiarCategoria(e.target.value)}>
            {!b.categoriaId && <option value="">Escoger…</option>}
            {categorias
              .filter((c) => c.activa || c.id === b.categoriaId)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
          </Desplegable>
        </Campo>
      </div>
      <Campo etiqueta="Descripción" error={error('descripcion')}>
        <TextoLargo
          placeholder="Una o dos frases con lo esencial"
          maxLength={LARGO.descripcion}
          value={b.descripcion}
          onChange={(e) => cambiar({ descripcion: e.target.value })}
        />
      </Campo>
      {inventarioActivo && (
        <Campo
          etiqueta="Unidades disponibles"
          ayuda="Opcional. No aparece en la página."
          error={/^\d*$/.test(b.unidades.trim()) ? error('unidades') : 'Se escribe un número entero, como 4.'}
        >
          <Texto
            inputMode="numeric"
            autoComplete="off"
            value={b.unidades}
            onChange={(e) => cambiar({ unidades: e.target.value })}
          />
        </Campo>
      )}
    </>
  )
}
