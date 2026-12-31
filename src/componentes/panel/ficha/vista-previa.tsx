'use client'
import { useState } from 'react'
import { instanteDesdeElSalvador } from '@/compartido/funciones/fechas'
import type { Color } from '@/compartido/tipos/valores'
import { Boton } from '../basicos/boton'
import { Campo, Deslizador } from '../basicos/campo'
import { Dialogo } from '../basicos/dialogo'
import { Opciones } from '../basicos/opciones'
import { usePanel } from '../marco/panel'
import { VistaDeProducto, type Vista } from '../negocio/vista-de-producto'
import { precioDe, type Paso } from './borrador'
import css from './ficha.module.css'

const FONDOS: Record<Color, string> = {
  azul: 'Azul',
  rosa: 'Rosa',
  azul_claro: 'Azul claro',
  blanco: 'Blanco',
}

export function VistaPrevia({
  b,
  cambiar,
  vista,
  alCambiarVista,
}: Omit<Paso, 'error'> & { vista: Vista; alCambiarVista: (vista: Vista) => void }) {
  const { reglas } = usePanel().datos
  const [ampliada, setAmpliada] = useState(false)
  const { precioCentavos, descuentoCentavos } = precioDe(b, reglas)
  const producto = {
    ...b,
    nombre: b.nombre || 'Nombre del producto',
    precioCentavos,
    descuento: descuentoCentavos
      ? { centavos: descuentoCentavos, fin: instanteDesdeElSalvador(b.fin)?.toISOString() ?? null }
      : null,
  }
  return (
    <div className={css.vista}>
      <Opciones
        titulo="Vista previa"
        opciones={[
          { valor: 'catalogo', nombre: 'Catálogo' },
          { valor: 'destacado', nombre: 'Destacado' },
          { valor: 'caja', nombre: 'Caja' },
        ]}
        valor={vista}
        alCambiar={alCambiarVista}
      />
      <div className={vista === 'destacado' ? undefined : vista === 'caja' ? css.caja : css.tarjeta}>
        <VistaDeProducto producto={producto} vista={vista} puesto={b.puesto} />
      </div>
      {vista === 'destacado' && (
        <>
          <div>
            <Boton variante="texto" onClick={() => setAmpliada(true)}>
              Ampliar
            </Boton>
          </div>
          <Opciones
            titulo="Color de fondo"
            opciones={(Object.keys(FONDOS) as Color[]).map((color) => ({
              valor: color,
              nombre: FONDOS[color],
              fondo: `var(--fondo-${color})`,
            }))}
            valor={b.color}
            alCambiar={(color) => cambiar({ color })}
          />
        </>
      )}
      {vista === 'caja' && b.foto && (
        <Campo
          etiqueta="Tamaño dentro de la caja"
          ayuda="Se asigna según la categoría. Se ajusta solo si se ve fuera de escala."
        >
          <Deslizador
            min={8}
            max={55}
            value={b.anchoCaja}
            onChange={(e) => cambiar({ anchoCaja: Number(e.target.value) })}
          />
        </Campo>
      )}
      {ampliada && (
        <Dialogo
          titulo="Vista previa ampliada"
          cabecera={<h2>Destacado</h2>}
          alCerrar={() => setAmpliada(false)}
        >
          <VistaDeProducto producto={producto} vista="destacado" puesto={b.puesto} />
        </Dialogo>
      )}
    </div>
  )
}
