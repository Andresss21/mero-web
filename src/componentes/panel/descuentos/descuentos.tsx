'use client'
import { useRouter } from 'next/navigation'
import type { FormaDeDescuento } from '@/compartido/funciones/monto-de-descuento'
import type { ProductoDelPanel } from '@/compartido/tipos/panel'
import { aplicarDescuento, quitarDescuento } from '@/entradas/panel/precios'
import { Boton } from '../basicos/boton'
import { Alerta } from '../basicos/mensaje'
import { Opciones } from '../basicos/opciones'
import { BarraDeAccion, Pantalla } from '../basicos/pantalla'
import { alternar } from '../estado/alternar'
import { conConflicto } from '../estado/con-conflicto'
import { contar } from '../estado/contar'
import { leerImporte } from '../estado/leer-importe'
import { useBorrador } from '../estado/use-borrador'
import { useGuardar } from '../estado/use-guardar'
import { usePanel } from '../marco/panel'
import { CampoDinero } from '../negocio/campo-dinero'
import { CampoFecha } from '../negocio/campo-fecha'
import { useFiltro } from '../negocio/filtro'
import { ListaDeProductos } from '../negocio/productos'
import { lineaDeDescuento } from './cuenta'
import css from './descuentos.module.css'

const NUEVO = { tipo: 'monto' as FormaDeDescuento['tipo'], valor: '', termina: '', ids: [] as string[] }
type ConPrecio = ProductoDelPanel & { precioCentavos: number }

export function Descuentos() {
  const { datos, ahora } = usePanel()
  const { valor: d, cambiar, reiniciar } = useBorrador(NUEVO)
  const router = useRouter()
  const aplicado = useGuardar(aplicarDescuento, {
    agregarAlAviso: ({ omitidos }) =>
      omitidos.length ? `. Se ${omitidos.length === 1 ? 'omitió 1' : `omitieron ${omitidos.length}`}` : '',
  })
  const quitado = useGuardar(quitarDescuento)

  const productos = datos.productos.filter((p): p is ConPrecio => p.enCatalogo && p.precioCentavos !== null)
  const { pasan, campos } = useFiltro(productos)
  const escogidos = productos.filter((p) => d.ids.includes(p.id))
  const conDescuento = escogidos.filter((p) => p.descuento)
  const valor = leerImporte(d.valor)
  const forma = valor ? { tipo: d.tipo, valor } : null

  const ocupado = aplicado.ocupado || quitado.ocupado
  const falla = aplicado.falla ?? quitado.falla
  const vistos = (lista: ConPrecio[]) => lista.map(({ id, version }) => ({ id, version }))
  const terminar = () => {
    reiniciar()
    router.push('/panel')
  }

  return (
    <Pantalla
      titulo="Poner un descuento"
      pie={
        <BarraDeAccion
          texto={
            escogidos.length
              ? contar(escogidos.length, 'producto escogido', 'productos escogidos')
              : 'Sin productos escogidos'
          }
          nota={<Alerta>{!falla?.campos && conConflicto(falla)}</Alerta>}
        >
          <Boton
            variante="secundario"
            disabled={!conDescuento.length || aplicado.ocupado}
            ocupado={quitado.ocupado && 'Quitando…'}
            onClick={() => {
              aplicado.olvidarFalla()
              quitado.guardar({ productos: vistos(conDescuento) }, terminar)
            }}
          >
            Quitar descuento
          </Boton>
          <Boton
            disabled={!escogidos.length || !forma || quitado.ocupado}
            ocupado={aplicado.ocupado && 'Aplicando…'}
            onClick={() => {
              quitado.olvidarFalla()
              if (forma)
                aplicado.guardar(
                  { ...forma, productos: vistos(escogidos), ...(d.termina && { termina: d.termina }) },
                  terminar,
                )
            }}
          >
            Aplicar descuento
          </Boton>
        </BarraDeAccion>
      }
    >
      <div className={css.forma}>
        <Opciones
          titulo="Tipo"
          opciones={[
            { valor: 'monto', nombre: 'Dólares' },
            { valor: 'porcentaje', nombre: 'Porcentaje' },
          ]}
          valor={d.tipo}
          alCambiar={(tipo) => cambiar({ tipo })}
        />
        <div className={css.valor}>
          <CampoDinero
            etiqueta="Descuento"
            unidad={d.tipo === 'monto' ? '$' : '%'}
            valor={d.valor}
            alCambiar={(texto) => cambiar({ valor: texto })}
            error={falla?.campos?.valor}
          />
        </div>
        <CampoFecha
          etiqueta="Termina el (opcional)"
          valor={d.termina}
          alCambiar={(termina) => cambiar({ termina })}
          error={falla?.campos?.termina}
        />
      </div>
      <section className={css.bloque}>
        <h2>¿A qué productos?</h2>
        {campos}
        <ListaDeProductos
          productos={pasan}
          vacia={productos.length ? 'Ningún producto coincide.' : 'Todavía no hay productos en el catálogo.'}
          fila={(p) => {
            const escogido = d.ids.includes(p.id)
            return {
              ...lineaDeDescuento(p as ConPrecio, { escogido, forma }, ahora),
              escogido: escogido && 'rosa',
              alEscoger: ocupado ? undefined : () => cambiar({ ids: alternar(d.ids, p.id) }),
            }
          }}
        />
      </section>
    </Pantalla>
  )
}
