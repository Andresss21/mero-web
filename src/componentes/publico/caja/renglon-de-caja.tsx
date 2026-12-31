import { flushSync } from 'react-dom'
import { dinero } from '@/compartido/funciones/dinero'
import { EnlaceWhatsapp } from '../comunes/enlace-whatsapp'
import { deBusqueda } from '../mensajes/mensajes'
import { cambiarCantidad } from './almacen'
import { Cantidad } from './cantidad'
import css from './cajon.module.css'
import type { Renglon } from './resolver-caja'

type Props = {
  renglon: Renglon
  /** El renglón desaparece con el botón que tenía el foco. */
  alSacar: () => void
}

export function RenglonDeCaja({ renglon: r, alSacar }: Props) {
  const cambiar = (cantidad: number) => {
    flushSync(() => cambiarCantidad(r.id, cantidad))
    if (cantidad < 1) alSacar()
  }
  if (r.estado === 'retirado')
    return (
      <li className={css.retirado}>
        <p>
          <strong>{r.nombre}</strong> ya no está en el catálogo. Lo sacamos del total.
        </p>
        <div>
          <EnlaceWhatsapp mensaje={deBusqueda(r.nombre)} registro={{ via: 'otro_modelo', termino: r.nombre }}>
            Preguntar por él
          </EnlaceWhatsapp>
          <button type="button" aria-label={`Quitar ${r.nombre}`} onClick={() => cambiar(0)}>
            Quitar
          </button>
        </div>
      </li>
    )
  return (
    <li>
      {r.foto ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={r.foto.chica} width={r.foto.ancho} height={r.foto.alto} alt="" />
      ) : (
        <span />
      )}
      <div>
        <strong>{r.nombre}</strong>
        <span>{dinero(r.precioCentavos * r.cantidad)}</span>
        {r.estado === 'cambio_precio' && <small>Cambió desde que lo agregaste.</small>}
      </div>
      <Cantidad nombre={r.nombre} cantidad={r.cantidad} alCambiar={cambiar} />
    </li>
  )
}
