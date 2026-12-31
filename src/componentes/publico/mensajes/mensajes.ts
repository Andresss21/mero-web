import { dinero } from '@/compartido/funciones/dinero'

// Todos los textos que se envían por WhatsApp.
type Pieza = { nombre: string; cantidad: number; precioCentavos: number }

export const deContacto = 'Hola Mero, ando buscando una pieza.'

/** `frase`: «un procesador». */
export const deCategoria = (frase: string) => `Hola, Mero. Ando buscando ${frase}. ¿Qué me recomiendan?`

export const deBusqueda = (buscado: string) =>
  buscado
    ? `Hola, Mero. Ando buscando: ${buscado}. ¿Lo consiguen?`
    : 'Hola, Mero. Ando buscando una pieza que no vi en el catálogo.'

/** «2 x MSI Pro MP251». */
export const conCantidad = ({ cantidad, nombre }: Pick<Pieza, 'nombre' | 'cantidad'>) =>
  cantidad > 1 ? `${cantidad} x ${nombre}` : nombre

/** Lo que va antes y después de las piezas. */
export function saludoYCierre(piezas: Pieza[]) {
  if (!piezas.length)
    return {
      saludo: 'Hola, Mero. Ando buscando una pieza que no vi en la página.',
      cierre: '¿Me ayudan a encontrarla?',
    }
  const varias = piezas.reduce((suma, p) => suma + p.cantidad, 0) > 1
  return {
    saludo: `Hola, Mero. Quiero ${varias ? 'estas piezas' : 'esta pieza'}:`,
    cierre: `¿Para cuándo me ${varias ? 'las' : 'la'} consiguen?`,
  }
}

export function deCaja(piezas: Pieza[], totalCentavos: number) {
  const { saludo, cierre } = saludoYCierre(piezas)
  return [
    saludo,
    ...piezas.map((p) => `- ${conCantidad(p)} (${dinero(p.precioCentavos * p.cantidad)})`),
    ...(piezas.length ? [`Total: ${dinero(totalCentavos)}`] : []),
    cierre,
  ].join('\n')
}

export const dePresupuesto = (busca: string, uso: string, monto: string) =>
  `Hola, Mero. Quiero ${busca} para ${uso}. Mi presupuesto es de ${monto}. ¿Qué me recomiendan?`

/** El código une el mensaje con lo que queda en las métricas. */
export const conCodigo = (mensaje: string, codigo: string) => `${mensaje}\n\nCódigo: ${codigo}`
