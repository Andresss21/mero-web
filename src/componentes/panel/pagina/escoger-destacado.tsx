'use client'
import { Boton } from '../basicos/boton'
import { Dialogo } from '../basicos/dialogo'
import { usePanel } from '../marco/panel'
import { useFiltro } from '../negocio/filtro'
import { ListaDeProductos } from '../negocio/productos'
import css from './pagina.module.css'

export function EscogerDestacado(p: {
  /** Del 1 al 5. */
  puesto: number
  portada: (string | null)[]
  /** `null` lo deja libre. */
  alEscoger: (id: string | null) => void
  alCerrar: () => void
}) {
  const { productos } = usePanel().datos
  const { pasan, campos } = useFiltro(productos.filter((x) => x.enCatalogo && !p.portada.includes(x.id)))
  const titulo = `Producto para el puesto ${p.puesto}`
  const escoger = (id: string | null) => {
    p.alEscoger(id)
    p.alCerrar()
  }
  return (
    <Dialogo titulo={titulo} cabecera={<h2>{titulo}</h2>} alCerrar={p.alCerrar}>
      <div className={css.escoger}>
        <p>Se muestran los productos en catálogo que todavía no están en la portada.</p>
        {campos}
        {p.portada[p.puesto - 1] && (
          <div>
            <Boton variante="secundario" onClick={() => escoger(null)}>
              Dejar libre el puesto
            </Boton>
          </div>
        )}
        <ListaDeProductos
          productos={pasan}
          vacia="Ningún producto por mostrar."
          fila={(x) => ({ alEscoger: () => escoger(x.id) })}
        />
      </div>
    </Dialogo>
  )
}
