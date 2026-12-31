'use client'
import { useState } from 'react'
import type { ProductoDelPanel } from '@/compartido/tipos/panel'
import { Campo, Desplegable, Texto } from '../basicos/campo'
import { filtrar, type Filtro } from '../estado/filtrar'
import { usePanel } from '../marco/panel'
import css from './filtro.module.css'

const TODO: Filtro = { texto: '', categoriaId: '' }

/** `pasan` son los productos que cumplen; `campos`, lo que se dibuja para escogerlos. */
export function useFiltro(productos: ProductoDelPanel[]) {
  const { datos } = usePanel()
  const [filtro, setFiltro] = useState(TODO)
  const presentes = new Set(productos.map((p) => p.categoriaId))
  return {
    pasan: filtrar(productos, filtro, datos),
    campos: (
      <div className={css.filtro} role="search">
        <Campo etiqueta="Buscar">
          <Texto
            type="search"
            value={filtro.texto}
            onChange={(e) => setFiltro({ ...filtro, texto: e.target.value })}
          />
        </Campo>
        <Campo etiqueta="Categoría">
          <Desplegable
            value={filtro.categoriaId}
            onChange={(e) => setFiltro({ ...filtro, categoriaId: e.target.value })}
          >
            <option value="">Todas</option>
            {datos.categorias
              .filter((c) => presentes.has(c.id))
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
          </Desplegable>
        </Campo>
      </div>
    ),
  }
}
