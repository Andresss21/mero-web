'use client'
import { useRouter } from 'next/navigation'
import { useRef } from 'react'
import { calcularPrecio } from '@/calculo/calcular-precio'
import { LARGO } from '@/compartido/tipos/negocio'
import type { Regla } from '@/compartido/tipos/panel'
import { eliminarRegla, guardarRegla } from '@/entradas/panel/precios'
import { Boton } from '../basicos/boton'
import { Campo, Texto } from '../basicos/campo'
import { Interruptor } from '../basicos/interruptor'
import { Alerta, Mensaje } from '../basicos/mensaje'
import { Opciones } from '../basicos/opciones'
import { BarraDeAccion, Pantalla } from '../basicos/pantalla'
import { conConflicto } from '../estado/con-conflicto'
import { Conflicto } from '../estado/conflicto'
import { contar } from '../estado/contar'
import { useBorrador } from '../estado/use-borrador'
import { useGuardar } from '../estado/use-guardar'
import { usePanel } from '../marco/panel'
import { Volver } from '../marco/volver'
import { CampoDinero } from '../negocio/campo-dinero'
import { describirRegla } from '../negocio/regla'
import { ResumenDePrecio } from '../negocio/resumen-de-precio'
import {
  armarEnvio,
  borradorDe,
  describirCambios,
  hayNumerosMalEscritos,
  precioNuevo,
  productosDe,
  reglaEscrita,
} from './borrador'
import { ProductosDeRegla } from './productos-de-regla'
import css from './reglas.module.css'

const LISTA = '/panel/reglas'
const COSTO_DE_EJEMPLO = 100_00

export function EditarRegla({ id }: { id: string }) {
  const regla = usePanel().datos.reglas.find((r) => r.id === id)
  if (regla) return <EditorDeRegla key={id} regla={regla} />
  return (
    <Pantalla titulo="Regla de precio" volver={<Volver a={LISTA} />}>
      <p>Esta regla ya no existe.</p>
    </Pantalla>
  )
}

/** Sin `regla`, crea una. */
export function EditorDeRegla({ regla = null }: { regla?: Regla | null }) {
  const { datos } = usePanel()
  const borrador = useBorrador(borradorDe(regla, datos))
  const { valor: b, sucio, cambiar, reiniciar, ajeno } = borrador
  const guardado = useGuardar(guardarRegla)
  const eliminado = useGuardar(eliminarRegla)
  const falla = guardado.falla ?? eliminado.falla
  const router = useRouter()
  // El mismo al reintentar: si el primer intento sí llegó, el servidor no crea otra.
  const idNueva = useRef<string>(null)

  const escrita = reglaEscrita(b)
  const cambian = datos.productos.filter((p) => precioNuevo(b, p) !== p.precioCentavos).length
  const salen = regla ? productosDe(regla, datos).filter((p) => !(p.id in b.productos)).length : 0
  const falta = [...(b.nombre.trim() ? [] : ['nombre']), ...(b.valor.trim() ? [] : ['valor'])]
  const malEscritos = hayNumerosMalEscritos(b)
  const unidad = b.tipo === 'porcentaje' ? '%' : '$'

  const terminar = () => {
    idNueva.current = null
    reiniciar()
    router.push(LISTA)
  }
  const guardar = () => {
    eliminado.olvidarFalla()
    const id = regla?.id ?? (idNueva.current ??= crypto.randomUUID())
    guardado.guardar(armarEnvio(id, b, datos), terminar)
  }

  return (
    <Pantalla
      titulo={regla ? 'Editar regla' : 'Crear regla'}
      volver={<Volver a={LISTA} />}
      pie={
        <BarraDeAccion
          texto={
            malEscritos
              ? 'Hay números por corregir.'
              : falta.length
                ? `Falta: ${falta.join(', ')}.`
                : cambian
                  ? `${contar(cambian, 'precio cambia', 'precios cambian')} al guardar`
                  : sucio
                    ? 'Ningún precio cambia al guardar'
                    : 'Sin cambios'
          }
          nota={
            <>
              {salen > 0 && (
                <Mensaje tono="nota">
                  {salen === 1
                    ? '1 producto sale de la regla y conserva su precio.'
                    : `${salen} productos salen de la regla y conservan su precio.`}
                </Mensaje>
              )}
              <Alerta>
                {!(falla?.campos?.nombre ?? falla?.campos?.valor) &&
                  !(falla?.codigo === 'CONFLICTO' && ajeno) &&
                  conConflicto(falla)}
              </Alerta>
            </>
          }
        >
          {regla && (
            <Boton
              variante="secundario"
              disabled={guardado.ocupado}
              ocupado={eliminado.ocupado && 'Eliminando…'}
              onClick={() => {
                guardado.olvidarFalla()
                eliminado.guardar({ id: regla.id, version: regla.version }, terminar)
              }}
            >
              Eliminar regla
            </Boton>
          )}
          <Boton
            disabled={!sucio || falta.length > 0 || malEscritos || eliminado.ocupado}
            ocupado={guardado.ocupado && 'Guardando…'}
            onClick={guardar}
          >
            Guardar regla
          </Boton>
        </BarraDeAccion>
      }
    >
      <div className={css.editor}>
        <div className={css.calculo}>
          <Campo etiqueta="Nombre" error={falla?.campos?.nombre}>
            <Texto
              placeholder="Ej.: Periféricos"
              maxLength={LARGO.regla}
              value={b.nombre}
              onChange={(e) => cambiar({ nombre: e.target.value })}
            />
          </Campo>
          <div className={css.dos}>
            <Opciones
              titulo="Se suma"
              opciones={[
                { valor: 'porcentaje', nombre: 'Porcentaje' },
                { valor: 'monto', nombre: 'Monto fijo' },
              ]}
              valor={b.tipo}
              alCambiar={(tipo) => cambiar({ tipo })}
            />
            <Opciones
              titulo="El valor es"
              opciones={[
                { valor: 'igual', nombre: 'Igual para todos' },
                { valor: 'propio', nombre: 'Distinto en cada producto' },
              ]}
              valor={b.valorPorProducto ? 'propio' : 'igual'}
              alCambiar={(v) => cambiar({ valorPorProducto: v === 'propio' })}
            />
            <CampoDinero
              etiqueta={
                b.valorPorProducto ? 'Valor inicial' : b.tipo === 'porcentaje' ? 'Porcentaje' : 'Monto'
              }
              unidad={unidad}
              ayuda={b.valorPorProducto ? 'Lo usan los productos que no tienen uno propio.' : undefined}
              valor={b.valor}
              alCambiar={(valor) => cambiar({ valor })}
              error={falla?.campos?.valor}
            />
            <Opciones
              titulo="Terminación"
              opciones={[
                { valor: 'exacta', nombre: 'Exacta' },
                { valor: '95', nombre: '.95' },
                { valor: '99', nombre: '.99' },
              ]}
              valor={b.terminacion}
              alCambiar={(terminacion) => cambiar({ terminacion })}
            />
          </div>
          <Interruptor
            etiqueta="Incluir el envío en el costo"
            activo={b.incluyeEnvio}
            alCambiar={(incluyeEnvio) => cambiar({ incluyeEnvio })}
          />
          <ResumenDePrecio
            titulo="Un costo de $100.00 se vende a"
            cuenta={escrita ? describirRegla(escrita) : 'Falta el valor para calcular.'}
            centavos={escrita && calcularPrecio(COSTO_DE_EJEMPLO, null, escrita, null)}
          />
        </div>
        <ProductosDeRegla id={regla?.id ?? null} b={b} cambiar={cambiar} unidad={unidad} />
      </div>
      <Conflicto borrador={borrador} guardado={guardado} describir={describirCambios} />
    </Pantalla>
  )
}
