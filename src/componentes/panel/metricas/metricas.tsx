'use client'
import type { ReactNode } from 'react'
import { dinero } from '@/compartido/funciones/dinero'
import { textoDeFecha } from '@/compartido/funciones/fechas'
import { precioVigente } from '@/compartido/funciones/precio-vigente'
import type { Metricas } from '@/compartido/tipos/panel'
import { Enlace } from '../basicos/boton'
import { Mensaje } from '../basicos/mensaje'
import { contar } from '../estado/contar'
import { usePanel } from '../marco/panel'
import { FilaDeProducto } from '../negocio/productos'
import { Barras } from './barras'
import css from './metricas.module.css'
import { conMayuscula, describirMensaje, NOMBRE_DE_VIA, presupuesto, textoDeSemana } from './textos'

const Bloque = (p: { titulo: string; children: ReactNode }) => (
  <section className={css.bloque}>
    <h2>{p.titulo}</h2>
    {p.children}
  </section>
)

/** Lo que pasó en la semana en curso y las tres anteriores. */
export function VistaDeMetricas({ metricas: m }: { metricas: Metricas }) {
  const { datos, ahora, puede } = usePanel()
  const mensajes = m.semanas.reduce((suma, s) => suma + s.mensajes, 0)
  const enCatalogo = datos.productos.filter((p) => p.enCatalogo)
  const quietos = enCatalogo.filter((p) => m.sinConsultas.some((s) => s.id === p.id))
  const { iniciadas, terminadas, porcentaje } = m.cajas

  return (
    <div className={css.metricas}>
      <Bloque
        titulo={`${mensajes ? contar(mensajes, 'mensaje', 'mensajes') : 'Ningún mensaje'} en cuatro semanas`}
      >
        <Barras
          verticales
          filas={m.semanas.map((s) => ({ nombre: textoDeSemana(s.inicio), cantidad: s.mensajes }))}
        />
        <Mensaje tono="nota">
          La última es la semana en curso. Se cuenta el mensaje preparado en la página: no confirma que se
          envió ni que hubo venta.
        </Mensaje>
      </Bloque>

      <Bloque titulo="De dónde llegan">
        {m.vias.length ? (
          <Barras filas={m.vias.map((v) => ({ nombre: NOMBRE_DE_VIA[v.via], cantidad: v.mensajes }))} />
        ) : (
          <p>Todavía no hay mensajes.</p>
        )}
      </Bloque>

      <Bloque
        titulo={
          porcentaje === null
            ? 'Cajas que terminan en mensaje'
            : `${porcentaje}% de las cajas terminan en mensaje`
        }
      >
        {porcentaje === null ? (
          <p>Nadie agregó productos a la caja en cuatro semanas.</p>
        ) : (
          <>
            <Barras
              filas={[
                { nombre: 'Cajas con productos', cantidad: iniciadas },
                { nombre: 'Mensajes preparados', cantidad: terminadas },
              ]}
            />
            <Mensaje tono="nota">
              El resto agregó productos y no siguió. Si el número baja, conviene revisar precios.
            </Mensaje>
          </>
        )}
      </Bloque>

      <Bloque titulo="Buscan y no encuentran">
        {m.noEncuentran.length ? (
          <>
            <Barras filas={m.noEncuentran.map((b) => ({ nombre: b.termino, cantidad: b.veces }))} />
            <Mensaje tono="nota">
              Búsquedas del catálogo sin resultado. Sirven para decidir qué traer.
            </Mensaje>
          </>
        ) : (
          <p>Todas las búsquedas del catálogo tuvieron resultado.</p>
        )}
      </Bloque>

      <Bloque titulo="Lo más pedido en la caja">
        {m.masPedidos.length ? (
          <ul className={css.lista}>
            {m.masPedidos.map((p) => (
              <li key={p.id ?? p.nombre}>
                <FilaDeProducto
                  producto={{
                    nombre: p.nombre,
                    foto: datos.productos.find((x) => x.id === p.id)?.foto ?? null,
                  }}
                  etiqueta={String(p.unidades)}
                />
              </li>
            ))}
          </ul>
        ) : (
          <p>Todavía no hay pedidos desde la caja.</p>
        )}
      </Bloque>

      <Bloque titulo="Sin consultas en cuatro semanas">
        {quietos.length > 0 && (
          <ul className={css.lista}>
            {quietos.map((p) => (
              <li key={p.id}>
                <FilaDeProducto
                  producto={p}
                  etiqueta={dinero(precioVigente(p.precioCentavos ?? 0, p.descuento, ahora).finalCentavos)}
                />
              </li>
            ))}
          </ul>
        )}
        {quietos.length > 0 && puede('catalogo:escribir') && (
          <div>
            <Enlace
              variante="secundario"
              href={{ pathname: '/panel/rotar', query: { salen: quietos.map((p) => p.id).join() } }}
            >
              Marcarlos para rotar
            </Enlace>
          </div>
        )}
        {!quietos.length && (
          <p>
            {enCatalogo.length
              ? 'Todos los productos del catálogo tuvieron consultas.'
              : 'No hay productos en catálogo.'}
          </p>
        )}
      </Bloque>

      <Bloque titulo="Pedidos por presupuesto">
        {m.presupuesto.usos.length ? (
          <Barras
            filas={m.presupuesto.usos.map((u) => ({ nombre: conMayuscula(u.uso), cantidad: u.pedidos }))}
          />
        ) : (
          <p>Todavía no hay pedidos por presupuesto.</p>
        )}
        {m.presupuesto.montoMasFrecuente !== null && (
          <p>
            El presupuesto más común es de <strong>{presupuesto(m.presupuesto.montoMasFrecuente)}</strong>.
          </p>
        )}
      </Bloque>

      <Bloque titulo="Últimos mensajes">
        {m.ultimos.length ? (
          <>
            <ul className={css.lista}>
              {m.ultimos.map((u) => (
                <li key={u.codigo} className={css.mensaje}>
                  <strong>{u.codigo}</strong>
                  <span>
                    {describirMensaje(u, datos.categorias)}
                    <small>
                      {NOMBRE_DE_VIA[u.via]}. {textoDeFecha(u.creadaEn)}
                    </small>
                  </span>
                  {u.totalCentavos !== null && <strong>{dinero(u.totalCentavos)}</strong>}
                </li>
              ))}
            </ul>
            <Mensaje tono="nota">
              El código va dentro del mensaje de WhatsApp y permite reconocerlo en la conversación.
            </Mensaje>
          </>
        ) : (
          <p>Todavía no hay mensajes.</p>
        )}
      </Bloque>
    </div>
  )
}
