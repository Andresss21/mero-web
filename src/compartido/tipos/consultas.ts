// Lo que la página envía a `/api/publico/*` y lo que recibe.

/** `POST /api/publico/verificar` */
export type PedidoDeVerificar = {
  lineas: { id: string; cantidad: number; precioVistoCentavos: number }[]
}
export type RespuestaDeVerificar = {
  lineas: (
    | { id: string; estado: 'vigente' | 'cambio_precio'; precioCentavos: number }
    | { id: string; estado: 'retirado' }
  )[]
  /** Sin contar los retirados. */
  totalCentavos: number
}

/** `id` lo crea el navegador con `crypto.randomUUID()`; `codigo`, con `crearCodigo()`. */
type Consulta = { tipo: 'consulta'; id: string; codigo: string } & (
  | { via: 'caja'; lineas: { id: string; cantidad: number }[] }
  | { via: 'presupuesto'; busca: string; uso: string; montoCentavos: number | null }
  | { via: 'otro_modelo'; categoriaId?: string; termino?: string }
  | { via: 'contacto' }
)

/** `POST /api/publico/registro`. Responde 204 aunque se descarte. */
export type Registro =
  | Consulta
  | { tipo: 'caja_iniciada'; id: string }
  | { tipo: 'busqueda_sin_resultado'; id: string; termino: string }
