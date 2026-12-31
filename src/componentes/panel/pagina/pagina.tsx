'use client'
import { dinero } from '@/compartido/funciones/dinero'
import { faltaParaPublicar } from '@/compartido/funciones/falta-para-publicar'
import { precioVigente } from '@/compartido/funciones/precio-vigente'
import { Pantalla } from '../basicos/pantalla'
import { usePanel } from '../marco/panel'
import { useFiltro } from '../negocio/filtro'
import { ListaDeProductos } from '../negocio/productos'
import css from './pagina.module.css'

/** Por ahora, buscar un producto y abrir su ficha. */
export function EditarLaPagina() {
  const { datos, ahora } = usePanel()
  const { pasan, campos } = useFiltro(datos.productos)
  return (
    <Pantalla titulo="Editar la página">
      <div className={css.bloque}>
        <p>Al escoger un producto se abren sus datos, su precio y su lugar.</p>
        {campos}
        <ListaDeProductos
          productos={pasan}
          vacia={datos.productos.length ? 'Ningún producto coincide.' : 'Todavía no hay productos.'}
          fila={(p) => {
            const falta = faltaParaPublicar({ tieneFoto: p.foto !== null, precioCentavos: p.precioCentavos })
            return {
              ruta: `/panel/producto/${p.id}`,
              detalle: falta.length
                ? `Falta: ${falta.join(', ')}`
                : dinero(precioVigente(p.precioCentavos!, p.descuento, ahora).finalCentavos),
              etiqueta: p.enCatalogo ? undefined : 'Fuera',
            }
          }}
        />
      </div>
    </Pantalla>
  )
}
