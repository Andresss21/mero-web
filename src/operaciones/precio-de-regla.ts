import 'server-only'
import { calcularPrecio } from '@/calculo/calcular-precio'
import { MAXIMO_CENTAVOS } from '@/compartido/funciones/dinero'
import type { Regla } from '@/compartido/tipos/panel'
import { ErrorDeNegocio } from '@/infraestructura/errores'
import type { ProductoCompleto } from '@/lecturas/productos'

/** El producto con el precio que le da la regla. */
export function conRegla(p: ProductoCompleto, regla: Regla, valorPropio: number | null): ProductoCompleto {
  const propio = regla.valorPorProducto ? valorPropio : null
  const precioCentavos = calcularPrecio(p.costoCentavos, p.envioCentavos, regla, propio)
  if (precioCentavos !== null && precioCentavos > MAXIMO_CENTAVOS)
    throw new ErrorDeNegocio('VALIDACION', `El precio de «${p.nombre}» sale demasiado alto.`)
  return { ...p, reglaId: regla.id, valorPropio: propio, precioCentavos }
}
