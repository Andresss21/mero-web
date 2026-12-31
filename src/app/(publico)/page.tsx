import { Portada } from '@/componentes/publico/inicio/portada'
import { dinero } from '@/compartido/funciones/dinero'
import { precioVigente } from '@/compartido/funciones/precio-vigente'
import { obtenerCatalogo } from '@/lecturas/publica'
import css from './provisional.module.css'

export default async function Inicio() {
  const { productos, generadoEn } = await obtenerCatalogo()
  const ahora = Date.parse(generadoEn)
  return (
    <>
      <Portada />
      {/* Provisional: cada una de estas secciones llega en su propia entrega. */}
      <section className={css.seccion} id="destacados">
        <h2>Catálogo de temporada</h2>
        <ul>
          {productos.map((p) => (
            <li key={p.id}>
              {p.nombre}: {dinero(precioVigente(p.precioCentavos, p.descuento, ahora).finalCentavos)}
            </li>
          ))}
        </ul>
      </section>
      <section className={css.seccion} id="ruta">
        <h2>Del chat a tu casa</h2>
      </section>
      <section className={css.seccion} id="presupuesto">
        <h2>Presupuesto</h2>
      </section>
      <section className={css.seccion} id="preguntas">
        <h2>Lo que siempre preguntan</h2>
      </section>
    </>
  )
}
