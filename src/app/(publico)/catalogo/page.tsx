import type { Metadata } from 'next'
import { obtenerCatalogo } from '@/lecturas/publica'
import css from '../provisional.module.css'

export const metadata: Metadata = { title: 'Catálogo | Mero' }

// Provisional: los estantes llegan en la segunda entrega.
export default async function Catalogo() {
  const { categorias, productos } = await obtenerCatalogo()
  return (
    <>
      <section className={css.seccion}>
        <h1>Nuestros productos</h1>
      </section>
      {categorias.map((c) => (
        <section className={css.seccion} id={c.id} key={c.id}>
          <h2>{c.nombre}</h2>
          <ul>
            {productos
              .filter((p) => p.categoriaId === c.id)
              .map((p) => (
                <li key={p.id}>{p.nombre}</li>
              ))}
          </ul>
        </section>
      ))}
    </>
  )
}
