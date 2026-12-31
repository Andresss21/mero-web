'use client'
import { useEffect, useRef, useState } from 'react'
import { Mero } from '../comunes/mero'
import { saltarA } from '../movimiento/scroll-suave'
import css from './catalogo.module.css'
import { Cinta } from './cinta'
import { Creditos } from './creditos'
import { Estante } from './estante'
import { filtrar, type Filtros } from './filtrar'
import { Lista } from './lista'
import { useCatalogo } from './proveedor'
import { useBusquedaSinResultado } from './use-busqueda-sin-resultado'
import { elegirCategoria, RUTA, useCategoria } from './use-categoria'
import { useEntrada } from './use-entrada'

const SIN_FILTROS: Omit<Filtros, 'categoria'> = { texto: '', orden: '' }

export function Catalogo() {
  const { catalogo, ahora } = useCatalogo()
  const cabeza = useRef<HTMLElement>(null)
  const estantesRef = useRef<HTMLElement>(null)
  const categoria = useCategoria(catalogo.categorias.map((c) => c.id))
  const [filtros, setFiltros] = useState(SIN_FILTROS)
  useEntrada(estantesRef, categoria)
  const buscado = filtros.texto.trim()

  useEffect(() => {
    const empezarDeCero = () => {
      if (location.pathname === RUTA && !location.hash) setFiltros(SIN_FILTROS)
    }
    addEventListener('hashchange', empezarDeCero)
    addEventListener('popstate', empezarDeCero)
    return () => {
      removeEventListener('hashchange', empezarDeCero)
      removeEventListener('popstate', empezarDeCero)
    }
  }, [])

  const elegir = (id: string) => {
    elegirCategoria(id)
    // Si ya se bajó, vuelve al comienzo de los estantes; la cinta queda arriba.
    const inicio = cabeza.current!.offsetHeight + 2
    if (scrollY > inicio) saltarA(inicio)
  }

  const productos = filtrar(catalogo, { ...filtros, categoria }, ahora)
  // En todo el catálogo: que falte en una categoría no significa que no haya.
  useBusquedaSinResultado(
    buscado,
    productos.length > 0 || filtrar(catalogo, { ...filtros, categoria: '' }, ahora).length > 0,
  )
  const enLista = buscado !== '' || filtros.orden !== '' || !catalogo.productos.length
  const estantes = catalogo.categorias.filter((c) => !categoria || c.id === categoria)
  const cantidad = productos.length

  return (
    <>
      <section className={css.cabeza} ref={cabeza}>
        <div>
          <h1>Nuestros productos</h1>
          <p>Catálogo de temporada, siempre rotando. Lo que no aparezca aquí también se consigue.</p>
        </div>
        <search className={css.filtros}>
          <label>
            <span>Buscar</span>
            <input
              type="search"
              placeholder="Modelo o marca"
              autoComplete="off"
              value={filtros.texto}
              onChange={(e) => setFiltros({ ...filtros, texto: e.target.value })}
            />
          </label>
          <label>
            <span>Ordenar</span>
            <select
              value={filtros.orden}
              onChange={(e) => setFiltros({ ...filtros, orden: e.target.value as Filtros['orden'] })}
            >
              <option value="">Categoría</option>
              <option value="menor">Precio más bajo</option>
              <option value="mayor">Precio más alto</option>
            </select>
          </label>
        </search>
        <Mero pose="asoma" className={css.mero} />
      </section>
      <Cinta catalogo={catalogo} elegida={categoria} alElegir={elegir} />
      <section className={css.estantes} aria-label="Productos" ref={estantesRef}>
        <p className={css.oculto} role="status">
          {cantidad ? `${cantidad} ${cantidad > 1 ? 'productos' : 'producto'}` : 'Sin resultados'}
        </p>
        {/* Quitar al cargar los precios reales. */}
        <p className={css.ejemplo}>Los precios son de ejemplo.</p>
        {enLista ? (
          <Lista productos={productos} ahora={ahora} buscado={buscado} />
        ) : (
          <div>
            {estantes.map((c, i) => (
              <Estante
                key={c.id}
                categoria={c}
                productos={productos.filter((p) => p.categoriaId === c.id)}
                ahora={ahora}
                primero={i === 0}
                unico={c.id === categoria}
                alAbrir={() => elegir(c.id)}
              />
            ))}
          </div>
        )}
        <Creditos productos={catalogo.productos} />
      </section>
    </>
  )
}
