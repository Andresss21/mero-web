'use client'
import { Dialogo } from '../basicos/dialogo'
import { VistaDeProducto } from '../negocio/vista-de-producto'
import css from './rotar.module.css'
import type { rotacion } from './rotacion'

/** Las categorías que cambian, con las tarjetas que mostraría la página. */
export function VistaDeRotacion(p: {
  categorias: ReturnType<typeof rotacion>['categorias']
  alCerrar: () => void
}) {
  return (
    <Dialogo titulo="Cómo queda el catálogo" cabecera={<h2>Cómo queda</h2>} alCerrar={p.alCerrar}>
      <div className={css.vista}>
        {p.categorias.map((c) => (
          <section key={c.id}>
            <h3>{c.nombre}</h3>
            {c.productos.length === 0 && <p>Queda sin productos.</p>}
            <ul className={css.tarjetas}>
              {c.productos.map((producto) => (
                <li key={producto.id}>
                  <VistaDeProducto producto={producto} />
                  {!producto.enCatalogo && <span className={css.entra}>Entra</span>}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Dialogo>
  )
}
