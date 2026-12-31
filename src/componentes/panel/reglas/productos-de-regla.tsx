'use client'
import { dinero } from '@/compartido/funciones/dinero'
import type { ProductoDelPanel } from '@/compartido/tipos/panel'
import { Boton } from '../basicos/boton'
import { Texto } from '../basicos/campo'
import { Mensaje } from '../basicos/mensaje'
import { contar } from '../estado/contar'
import { leerImporte } from '../estado/leer-importe'
import { usePanel } from '../marco/panel'
import { useFiltro } from '../negocio/filtro'
import { ListaDeProductos } from '../negocio/productos'
import { conProducto, precioNuevo, sinProducto, type BorradorDeRegla } from './borrador'
import css from './reglas.module.css'

type Props = {
  /** De la regla que se edita. */
  id: string | null
  b: BorradorDeRegla
  cambiar: (campos: Partial<BorradorDeRegla>) => void
  unidad: '$' | '%'
}

/** Con un valor para todos, se marcan en una lista. Con uno por producto, los marcados pasan arriba con su campo. */
export function ProductosDeRegla({ id, b, cambiar, unidad }: Props) {
  const { datos } = usePanel()
  const estaDentro = (p: ProductoDelPanel) => p.id in b.productos
  const { pasan, campos } = useFiltro(
    b.valorPorProducto ? datos.productos.filter((p) => !estaDentro(p)) : datos.productos,
  )
  const dentro = datos.productos.filter(estaDentro)
  const quitar = (p: ProductoDelPanel) => cambiar({ productos: sinProducto(b.productos, p.id) })

  const fila = (p: ProductoDelPanel) => {
    const escogido = estaDentro(p)
    const { reglaId, costoCentavos } = p.interno ?? {}
    if (!escogido && !costoCentavos && p.enCatalogo) return { detalle: 'Falta el precio de proveedor' }
    const otra = !escogido && reglaId !== id && datos.reglas.find((r) => r.id === reglaId)
    const precio = cambioDePrecio(b, p)
    return {
      detalle: otra
        ? `${precio}. Ahora en ${otra.nombre}`
        : !escogido && id && reglaId === id
          ? `${precio}. Sale de la regla`
          : precio,
      escogido: escogido && ('azul' as const),
      alEscoger: () => (escogido ? quitar(p) : cambiar({ productos: conProducto(b.productos, p.id) })),
    }
  }

  return (
    <>
      <section className={css.bloque} aria-label="Productos con esta regla">
        <div className={css.linea}>
          <h2>Productos con esta regla</h2>
          <span>{contar(dentro.length, 'producto', 'productos')}</span>
        </div>
        {b.valorPorProducto ? (
          <>
            {!dentro.length && (
              <Mensaje tono="nota">Ninguno todavía. Se agregan desde la lista de abajo.</Mensaje>
            )}
            <ul className={css.propios}>
              {dentro.map((p) => (
                <li key={p.id} className={css.propio}>
                  {p.foto ? (
                    // eslint-disable-next-line @next/next/no-img-element -- ya viene en dos tamaños y en WebP
                    <img src={p.foto.chica} width={52} height={46} alt="" loading="lazy" />
                  ) : (
                    <span />
                  )}
                  <div>
                    <p>{p.nombre}</p>
                    <Mensaje tono="nota">{cambioDePrecio(b, p)}</Mensaje>
                  </div>
                  <span className={css.valor}>
                    {unidad === '$' && '$'}
                    <Texto
                      inputMode="decimal"
                      autoComplete="off"
                      aria-label={`Valor de ${p.nombre}`}
                      aria-invalid={
                        b.productos[p.id]!.trim() && leerImporte(b.productos[p.id]!) === null
                          ? true
                          : undefined
                      }
                      placeholder={b.valor}
                      value={b.productos[p.id]}
                      onChange={(e) => cambiar({ productos: conProducto(b.productos, p.id, e.target.value) })}
                    />
                    {unidad === '%' && '%'}
                  </span>
                  <Boton
                    variante="texto"
                    aria-label={`Quitar ${p.nombre} de la regla`}
                    onClick={() => quitar(p)}
                  >
                    Quitar
                  </Boton>
                </li>
              ))}
            </ul>
          </>
        ) : (
          <>
            {campos}
            <ListaDeProductos productos={pasan} vacia="Ningún producto por mostrar." fila={fila} />
          </>
        )}
      </section>
      {b.valorPorProducto && (
        <section className={css.bloque} aria-label="Agregar productos">
          <h2>Agregar productos</h2>
          {campos}
          <ListaDeProductos productos={pasan} vacia="Ningún producto por mostrar." fila={fila} />
        </section>
      )}
    </>
  )
}

/** `$44.95 → $56.95`, o solo el precio si no cambia. */
function cambioDePrecio(b: BorradorDeRegla, p: ProductoDelPanel) {
  const texto = (centavos: number | null) => (centavos === null ? 'Sin precio' : dinero(centavos))
  const nuevo = precioNuevo(b, p)
  return nuevo === p.precioCentavos ? texto(nuevo) : `${texto(p.precioCentavos)} → ${texto(nuevo)}`
}
