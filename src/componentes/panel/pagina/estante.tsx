'use client'
import { VISIBLES_POR_CATEGORIA } from '@/compartido/tipos/negocio'
import type { DatosPanel, ProductoDelPanel } from '@/compartido/tipos/panel'
import { ordenarCategoria } from '@/entradas/panel/productos'
import { Alerta } from '../basicos/mensaje'
import { conConflicto } from '../estado/con-conflicto'
import { contar } from '../estado/contar'
import { useOrden } from '../estado/use-orden'
import { EnlaceDelPanel } from '../marco/enlace-del-panel'
import { VistaDeProducto } from '../negocio/vista-de-producto'
import css from './pagina.module.css'
import { Mover, Pieza } from './pieza'
import { useArrastre } from './use-arrastre'

/** Una categoría como en la página, para ordenarla. Cada cambio se guarda al instante. */
export function Estante(p: { categoria: DatosPanel['categorias'][number]; productos: ProductoDelPanel[] }) {
  const { id: categoriaId, nombre } = p.categoria
  const orden = useOrden(
    p.productos.map((x) => x.id),
    (o) => ordenarCategoria({ categoriaId, ...o }),
  )
  const arrastre = useArrastre(orden.mover)
  // Si algo salió del catálogo mientras se guardaba, ya no está entre los productos.
  const productos = orden.lista.flatMap((id) => p.productos.find((x) => x.id === id) ?? [])
  const total = productos.length

  return (
    <section className={css.banda} aria-label={nombre}>
      <header className={css.titulo}>
        <h2>{nombre}</h2>
        <span>{contar(total, 'producto', 'productos')}</span>
      </header>
      <Alerta>{conConflicto(orden.falla)}</Alerta>
      {total === 0 && (
        <p className={css.vacia}>
          La página invita a cotizar en esta categoría.{' '}
          <EnlaceDelPanel href="/panel/rotar">Poner productos</EnlaceDelPanel>
        </p>
      )}
      <ol className={css.tarjetas}>
        {productos.map((producto, i) => (
          <li key={producto.id} {...arrastre(i)}>
            <Pieza id={producto.id} nombre={producto.nombre} seArrastra={total > 1}>
              <VistaDeProducto producto={producto} vista="pagina" />
            </Pieza>
            <div className={css.pie}>
              <span>{i < VISIBLES_POR_CATEGORIA ? 'Se ve en «Todo»' : 'Al abrir la categoría'}</span>
              {total > 1 && (
                <Mover nombre={producto.nombre} lugar={i} total={total} mover={(a) => orden.mover(i, a)} />
              )}
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
