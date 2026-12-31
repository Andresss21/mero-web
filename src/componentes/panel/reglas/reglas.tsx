'use client'
import { Enlace } from '../basicos/boton'
import { Mensaje } from '../basicos/mensaje'
import { Pantalla } from '../basicos/pantalla'
import { contar } from '../estado/contar'
import { EnlaceDelPanel } from '../marco/enlace-del-panel'
import { usePanel } from '../marco/panel'
import { describirRegla } from '../negocio/regla'
import { productosDe } from './borrador'
import css from './reglas.module.css'

export function Reglas() {
  const { datos, puede } = usePanel()
  return (
    <Pantalla titulo="Reglas de precio">
      {puede('costos:leer') ? (
        <div className={css.bloque}>
          <div className={css.linea}>
            <p>Cada regla calcula el precio de venta a partir del costo.</p>
            <Enlace variante="secundario" href="/panel/reglas/nueva">
              Crear regla
            </Enlace>
          </div>
          {datos.reglas.length === 0 && (
            <p>Todavía no hay reglas. Mientras tanto, cada precio se escribe en la ficha de su producto.</p>
          )}
          <ul className={css.reglas}>
            {datos.reglas.map((r) => (
              <li key={r.id}>
                <EnlaceDelPanel className={css.regla} href={`/panel/reglas/${r.id}`}>
                  <span className={css.nombre}>{r.nombre}</span>
                  <span>{describirRegla(r)}</span>
                  <span className={css.cuantos}>
                    {contar(productosDe(r, datos).length, 'producto', 'productos')}
                  </span>
                </EnlaceDelPanel>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <Mensaje tono="nota">No se cuenta con permiso para ver los costos.</Mensaje>
      )}
    </Pantalla>
  )
}
