'use client'
import { dinero } from '@/compartido/funciones/dinero'
import { instanteDesdeElSalvador } from '@/compartido/funciones/fechas'
import { Boton } from '../basicos/boton'
import { Mensaje } from '../basicos/mensaje'
import { Opciones } from '../basicos/opciones'
import { textoDeImporte } from '../estado/texto-de-importe'
import { usePanel } from '../marco/panel'
import { CampoDinero } from '../negocio/campo-dinero'
import { CampoFecha } from '../negocio/campo-fecha'
import { valorDeRegla } from '../negocio/regla'
import { ResumenDePrecio } from '../negocio/resumen-de-precio'
import { precioDe, type Paso } from './borrador'
import css from './ficha.module.css'

export function PasoPrecio({ b, cambiar, error }: Paso) {
  const { datos, ahora, puede } = usePanel()
  const { regla, precioCentavos, costoCentavos, envioCentavos, costoTotal, valorPropio, descuentoCentavos } =
    precioDe(b, datos.reglas)
  const conCostos = puede('costos:leer')

  const instante = instanteDesdeElSalvador(b.fin)
  const vencido = instante !== null && instante.getTime() <= ahora
  const excesivo =
    precioCentavos !== null && descuentoCentavos !== null && descuentoCentavos >= precioCentavos
  const rebaja = vencido || excesivo ? 0 : (descuentoCentavos ?? 0)
  const final = precioCentavos === null ? null : precioCentavos - rebaja

  const valor = regla?.valorPorProducto ? (valorPropio ?? regla.valor) : regla?.valor
  const cuenta = !regla
    ? 'El precio se escribe directo, sin cálculo.'
    : precioCentavos === null || !costoCentavos
      ? 'Falta el precio de proveedor para calcular.'
      : [
          `${dinero(costoCentavos + (regla.incluyeEnvio ? (envioCentavos ?? 0) : 0))} de costo`,
          ` + ${valorDeRegla(regla.tipo, valor!)}`,
          regla.terminacion === 'exacta' ? '' : `, terminado en .${regla.terminacion}`,
        ].join('')

  return (
    <>
      <h2>¿A cuánto se vende?</h2>
      {conCostos && (
        <>
          <div className={css.dos}>
            <CampoDinero
              etiqueta="Precio de proveedor"
              valor={b.costo}
              alCambiar={(costo) => cambiar({ costo })}
              error={error('precio.costoCentavos')}
            />
            <CampoDinero
              etiqueta="Envío"
              valor={b.envio}
              alCambiar={(envio) => cambiar({ envio })}
              error={error('precio.envioCentavos')}
            />
          </div>
          <Opciones
            titulo="Regla de precio"
            opciones={[
              ...datos.reglas.map((r) => ({ valor: r.id, nombre: r.nombre })),
              { valor: '', nombre: 'Precio directo' },
            ]}
            valor={b.reglaId}
            alCambiar={(reglaId) =>
              cambiar({
                reglaId,
                // Al pasar a precio directo, se parte del que había.
                ...(!reglaId && precioCentavos && { directo: textoDeImporte(precioCentavos) }),
              })
            }
          />
          {regla?.valorPorProducto && (
            <CampoDinero
              etiqueta={
                regla.tipo === 'porcentaje' ? 'Porcentaje de este producto' : 'Aumento de este producto'
              }
              unidad={regla.tipo === 'porcentaje' ? '%' : '$'}
              ayuda={`Vacío, usa el de la regla: ${valorDeRegla(regla.tipo, regla.valor)}.`}
              valor={b.valorPropio}
              alCambiar={(valorPropio) => cambiar({ valorPropio })}
              error={error('precio.valorPropio')}
            />
          )}
          {!regla && (
            <CampoDinero
              etiqueta="Precio de venta"
              valor={b.directo}
              alCambiar={(directo) => cambiar({ directo })}
              error={error('precio.precioCentavos')}
            />
          )}
        </>
      )}
      <ResumenDePrecio
        titulo="Precio de venta"
        cuenta={conCostos ? cuenta : 'Sin contar el descuento.'}
        centavos={precioCentavos}
      />

      <div className={css.bloque}>
        <h3>Descuento</h3>
        <div className={`${css.dos} ${css.conFecha}`}>
          <CampoDinero
            etiqueta="Descuento"
            ayuda="Opcional."
            valor={b.descuento}
            alCambiar={(descuento) => cambiar({ descuento })}
            error={
              excesivo
                ? 'Es igual o mayor que el precio: no se aplica.'
                : (error('descuento.centavos') ?? error('descuento'))
            }
          />
          <CampoFecha
            etiqueta="Termina el (opcional)"
            valor={b.fin}
            alCambiar={(fin) => cambiar({ fin })}
            error={vencido ? 'La fecha ya pasó: el descuento no se aplica.' : error('descuento.fin')}
          />
        </div>
        {(b.descuento || b.fin) && (
          <Boton variante="texto" onClick={() => cambiar({ descuento: '', fin: '' })}>
            Quitar descuento
          </Boton>
        )}
        {rebaja > 0 && final !== null && (
          <ResumenDePrecio
            titulo="Precio con descuento"
            cuenta={`${dinero(precioCentavos!)} menos ${dinero(rebaja)}`}
            centavos={final}
          />
        )}
      </div>

      {final !== null && costoTotal !== null && (
        <>
          {final < costoTotal && (
            <Mensaje tono="alerta">
              El precio final queda por debajo del costo ({dinero(costoTotal)}).
            </Mensaje>
          )}
          <Mensaje tono="nota">
            Costo {dinero(costoTotal)}. Ganancia por unidad: {dinero(final - costoTotal)}. Ninguno de los dos
            aparece en la página.
          </Mensaje>
        </>
      )}
    </>
  )
}
