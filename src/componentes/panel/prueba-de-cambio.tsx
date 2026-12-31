'use client'
import { aplicarDescuento } from '@/entradas/panel/precios'
import { Boton } from './basicos/boton'
import { Alerta } from './basicos/mensaje'
import { useGuardar } from './estado/use-guardar'
import { usePanel } from './marco/panel'
import css from './prueba-de-cambio.module.css'

/** Provisional: descuenta un dólar, para ver el cambio en la página. */
export function PruebaDeCambio() {
  const { productos } = usePanel().datos
  const { guardar, ocupado, falla } = useGuardar(aplicarDescuento)
  return (
    <div className={css.prueba}>
      <h1>¿Qué cambia hoy en la página?</h1>
      <Alerta>{falla?.mensaje}</Alerta>
      <ul>
        {productos
          .filter((p) => p.enCatalogo && !p.descuento)
          .map(({ id, version, nombre }) => (
            <li key={id}>
              {nombre}
              <Boton
                variante="secundario"
                disabled={ocupado}
                onClick={() => guardar({ productos: [{ id, version }], tipo: 'monto', valor: 100 })}
              >
                Descontar $1
              </Boton>
            </li>
          ))}
      </ul>
    </div>
  )
}
