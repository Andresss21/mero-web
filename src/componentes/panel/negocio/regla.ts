import { dinero } from '@/compartido/funciones/dinero'
import type { Regla } from '@/compartido/tipos/panel'

/** `30%` o `$15.00`. */
export const valorDeRegla = (tipo: Regla['tipo'], valor: number) =>
  tipo === 'porcentaje' ? `${valor / 100}%` : dinero(valor)

/** `30% sobre el costo y el envío, terminado en .95`. */
export const describirRegla = (r: Omit<Regla, 'id' | 'version' | 'nombre'>) =>
  [
    r.valorPorProducto
      ? `${r.tipo === 'porcentaje' ? 'Porcentaje' : 'Monto'} propio de cada producto`
      : valorDeRegla(r.tipo, r.valor),
    r.incluyeEnvio ? ' sobre el costo y el envío' : ' sobre el costo',
    r.terminacion === 'exacta' ? '' : `, terminado en .${r.terminacion}`,
  ].join('')
