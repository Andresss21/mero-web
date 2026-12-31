import { crearCodigo } from '@/compartido/funciones/codigo'
import { MAXIMO_POR_PIEZA } from '@/compartido/tipos/negocio'
import type { PedidoDeVerificar, RespuestaDeVerificar } from '@/compartido/tipos/consultas'
import { nuevoId, registrar } from '../mensajes/registrar'
import { leerGuardada, VACIA, type Caja, type Linea } from './guardada'

const CLAVE = 'mero.caja.v1'
const ESPERA_DE_VERIFICAR = 2500

/** Precios que confirmó el servidor. `null`: ya no está en el catálogo. */
export type Verificados = Record<string, number | null>
type Estado = Caja & { verificados: Verificados }

const INICIAL: Estado = { ...VACIA, verificados: {} }
const oyentes = new Set<() => void>()
let estado: Estado | null = null

export function leer(): Estado {
  return (estado ??= { ...leerGuardada(deNavegador(), Date.now()), verificados: {} })
}
/** Al generar la página todavía no se sabe qué hay en la caja. */
export const leerEnServidor = () => INICIAL

export function suscribir(avisar: () => void) {
  if (!oyentes.size) addEventListener('storage', alCambiarOtraPestana)
  oyentes.add(avisar)
  return () => {
    oyentes.delete(avisar)
    if (!oyentes.size) removeEventListener('storage', alCambiarOtraPestana)
  }
}

/** `cantidad` en 0 la saca. */
export function cambiarCantidad(id: string, cantidad: number) {
  const { lineas } = leer()
  cambiarLineas(
    cantidad < 1
      ? lineas.filter((l) => l.id !== id)
      : lineas.map((l) => (l.id === id ? { ...l, cantidad: Math.min(cantidad, MAXIMO_POR_PIEZA) } : l)),
  )
}

export function agregar(producto: { id: string; nombre: string }, precioVistoCentavos: number) {
  const { lineas, contada } = leer()
  const actual = lineas.find((l) => l.id === producto.id)
  if (actual) return cambiarCantidad(actual.id, actual.cantidad + 1)
  if (!contada) registrar({ tipo: 'caja_iniciada', id: nuevoId() })
  cambiarLineas([...lineas, { id: producto.id, nombre: producto.nombre, cantidad: 1, precioVistoCentavos }], {
    contada: true,
  })
}

/** Deja listo el código del mensaje y, sin hacer esperar, compara los precios con los de este momento. */
export function prepararMensaje() {
  const { lineas, envio } = leer()
  if (!envio) cambiar({ envio: { id: nuevoId(), codigo: crearCodigo(), abierto: false } })
  void verificar(lineas)
}

/** Al abrir WhatsApp. La próxima pieza empieza otra caja para las métricas. */
export function marcarAbierto() {
  const { envio } = leer()
  if (envio) cambiar({ contada: false, envio: { ...envio, abierto: true } })
}

function cambiarLineas(lineas: Linea[], mas: Partial<Caja> = {}) {
  // Un mensaje que ya se abrió conserva su código; el de la caja nueva es otro.
  const envio = leer().envio?.abierto ? null : leer().envio
  cambiar({ lineas, cambiada: Date.now(), envio, ...mas })
}

function cambiar(cambio: Partial<Estado>) {
  estado = { ...leer(), ...cambio }
  const { lineas, cambiada, contada, envio } = estado
  try {
    localStorage.setItem(CLAVE, JSON.stringify({ lineas, cambiada, contada, envio } satisfies Caja))
  } catch {
    // Sin almacenamiento, la caja funciona mientras no se recargue.
  }
  oyentes.forEach((avisar) => avisar())
}

function deNavegador() {
  try {
    return localStorage.getItem(CLAVE)
  } catch {
    return null
  }
}

function alCambiarOtraPestana(e: StorageEvent) {
  // `null`: se borró todo.
  if (e.key !== CLAVE && e.key !== null) return
  estado = { ...leerGuardada(deNavegador(), Date.now()), verificados: leer().verificados }
  oyentes.forEach((avisar) => avisar())
}

/** Si falla o tarda, el mensaje sigue como está: nunca impide abrir WhatsApp. */
async function verificar(lineas: Linea[]) {
  try {
    const respuesta = await fetch('/api/publico/verificar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        lineas: lineas.map(({ id, cantidad, precioVistoCentavos }) => ({
          id,
          cantidad,
          precioVistoCentavos,
        })),
      } satisfies PedidoDeVerificar),
      signal: AbortSignal.timeout(ESPERA_DE_VERIFICAR),
    })
    if (!respuesta.ok) return
    const { lineas: revisadas }: RespuestaDeVerificar = await respuesta.json()
    const nuevos = revisadas.map((l) => [l.id, l.estado === 'retirado' ? null : l.precioCentavos])
    cambiar({ verificados: { ...leer().verificados, ...Object.fromEntries(nuevos) } })
  } catch {
    // Sin conexión, o tardó demasiado.
  }
}
