import { dinero } from '@/compartido/funciones/dinero'
import type { DatosPanel, Metricas } from '@/compartido/tipos/panel'
import type { Via } from '@/compartido/tipos/valores'

export const NOMBRE_DE_VIA: Record<Via, string> = {
  caja: 'La caja',
  presupuesto: 'Pedido por presupuesto',
  otro_modelo: '«¿Otro modelo?»',
  contacto: 'Contacto directo',
}

export const conMayuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1)

/** Los presupuestos suelen ser cifras cerradas: `$700`, no `$700.00`. */
export const presupuesto = (centavos: number) => dinero(centavos).replace(/\.00$/, '')

const mes = new Intl.DateTimeFormat('es-SV', { month: 'short', timeZone: 'UTC' })

/** El lunes `2026-11-30` → `30 nov a 6 dic`. Las fechas llegan sin hora: se leen en UTC para no moverlas. */
export function textoDeSemana(lunes: string) {
  const inicio = new Date(lunes)
  const fin = new Date(inicio)
  fin.setUTCDate(fin.getUTCDate() + 6)
  const mismoMes = inicio.getUTCMonth() === fin.getUTCMonth()
  return `${inicio.getUTCDate()}${mismoMes ? '' : ` ${mes.format(inicio)}`} a ${fin.getUTCDate()} ${mes.format(fin)}`
}

/** Qué se pidió en un mensaje, en una línea. */
export function describirMensaje(m: Metricas['ultimos'][number], categorias: DatosPanel['categorias']) {
  switch (m.via) {
    case 'caja':
      return m.productos.map((p) => (p.cantidad > 1 ? `${p.nombre} ×${p.cantidad}` : p.nombre)).join(', ')
    case 'presupuesto': {
      const pedido = [m.busca, m.uso && `para ${m.uso}`].filter(Boolean).join(' ')
      const partes = [pedido, m.montoCentavos !== null && presupuesto(m.montoCentavos)]
      return conMayuscula(partes.filter(Boolean).join(', ')) || 'Sin detalles'
    }
    case 'otro_modelo':
      return m.termino
        ? `Buscó «${m.termino}»`
        : (categorias.find((c) => c.id === m.categoriaId)?.nombre ?? 'Sin detalles')
    case 'contacto':
      return 'Sin producto escogido'
  }
}
