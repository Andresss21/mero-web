'use client'
import { useState } from 'react'
import { dinero } from '@/compartido/funciones/dinero'
import { faltaParaPublicar } from '@/compartido/funciones/falta-para-publicar'
import { precioVigente } from '@/compartido/funciones/precio-vigente'
import type { ProductoDelPanel } from '@/compartido/tipos/panel'
import { Campo, Texto } from '../basicos/campo'
import { Pantalla } from '../basicos/pantalla'
import { filtrar } from '../estado/filtrar'
import { EnlaceDelPanel } from '../marco/enlace-del-panel'
import { usePanel } from '../marco/panel'
import { ListaDeProductos } from '../negocio/productos'
import { Cinta, FUERA, TODO } from './cinta'
import { Estante } from './estante'
import css from './pagina.module.css'
import { Portada } from './portada'

/** La página como la ve la gente: cada tarjeta abre su ficha y se puede cambiar de lugar. */
export function EditarLaPagina() {
  const { datos, ahora } = usePanel()
  const [texto, setTexto] = useState('')
  const [parte, setParte] = useState(TODO)
  const dentro = datos.productos.filter((p) => p.enCatalogo)
  const categorias = datos.categorias
    .filter((c) => c.activa)
    .map((c) => ({ ...c, productos: dentro.filter((p) => p.categoriaId === c.id) }))
  const fuera = filtrar(
    datos.productos.filter((p) => !p.enCatalogo),
    { texto: '', categoriaId: '' },
    datos,
  )

  const fila = (p: ProductoDelPanel) => {
    const falta = faltaParaPublicar({ tieneFoto: p.foto !== null, precioCentavos: p.precioCentavos })
    return {
      ruta: `/panel/producto/${p.id}`,
      detalle: falta.length
        ? `Falta: ${falta.join(', ')}`
        : dinero(precioVigente(p.precioCentavos!, p.descuento, ahora).finalCentavos),
      etiqueta: p.enCatalogo ? undefined : 'Fuera',
    }
  }

  return (
    <Pantalla titulo="Editar la página" deOrillaAOrilla>
      <section className={css.portada} aria-label="Portada">
        <div className={css.titulo}>
          <h2>Portada</h2>
          <div className={css.buscar} role="search">
            <Campo etiqueta="Buscar un producto para editar">
              <Texto type="search" value={texto} onChange={(e) => setTexto(e.target.value)} />
            </Campo>
          </div>
        </div>
        {texto.trim() && (
          <section className={css.resultados} aria-label="Resultados">
            <ListaDeProductos
              productos={filtrar(datos.productos, { texto, categoriaId: '' }, datos)}
              vacia="Ningún producto coincide."
              fila={fila}
            />
          </section>
        )}
        <Portada />
      </section>
      <Cinta categorias={categorias} fuera={fuera.length} valor={parte} alCambiar={setParte} />
      <div className={css.catalogo}>
        {categorias
          .filter((c) => parte === TODO || parte === c.id)
          .map((c) => (
            <Estante key={c.id} categoria={c} productos={c.productos} />
          ))}
        {(parte === TODO || parte === FUERA) && (
          <section className={css.banda} aria-label="Fuera del catálogo">
            <header className={css.titulo}>
              <h2>Fuera del catálogo</h2>
              <EnlaceDelPanel href="/panel/rotar">Rotar el catálogo</EnlaceDelPanel>
            </header>
            <ListaDeProductos
              productos={fuera}
              vacia="Todos los productos están en el catálogo."
              fila={(p) => ({ ...fila(p), etiqueta: undefined })}
            />
          </section>
        )}
      </div>
    </Pantalla>
  )
}
