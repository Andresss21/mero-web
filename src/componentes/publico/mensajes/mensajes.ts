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

export function deCaja(piezas: Pieza[], totalCentavos: number) {
  const varias = piezas.reduce((suma, p) => suma + p.cantidad, 0) > 1
  return [
    `Hola, Mero. Quiero ${varias ? 'estas piezas' : 'esta pieza'}:`,
    ...piezas.map(
      (p) =>
        `- ${p.cantidad > 1 ? `${p.cantidad} x ` : ''}${p.nombre} (${dinero(p.precioCentavos * p.cantidad)})`,
    ),
    `Total: ${dinero(totalCentavos)}`,
    `¿Para cuándo me ${varias ? 'las' : 'la'} consiguen?`,
  ].join('\n')
}

/** El código une el mensaje con lo que queda en las métricas. */
export const conCodigo = (mensaje: string, codigo: string) => `${mensaje}\n\nCódigo: ${codigo}`
