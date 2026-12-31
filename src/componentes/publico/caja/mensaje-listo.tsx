import { dinero } from '@/compartido/funciones/dinero'
import { telefonoVisible } from '@/compartido/funciones/whatsapp'
import boton from '../comunes/boton.module.css'
import { EnlaceWhatsapp } from '../comunes/enlace-whatsapp'
import { Mero } from '../comunes/mero'
import { conCodigo, deCaja } from '../mensajes/mensajes'
import { marcarAbierto } from './almacen'
import css from './cajon.module.css'
import type { Envio } from './guardada'
import type { resolverCaja } from './resolver-caja'

type Props = Pick<ReturnType<typeof resolverCaja>, 'renglones' | 'vigentes' | 'totalCentavos'> & {
  envio: Envio
}

export function MensajeListo({ renglones, vigentes, totalCentavos, envio }: Props) {
  const mensaje = deCaja(vigentes, totalCentavos)
  const cambios = renglones.filter((r) => r.estado !== 'vigente')
  return (
    <>
      {/* Siempre presente: los lectores de pantalla solo avisan lo que cambia dentro. */}
      <ul className={css.cambios} role="status" aria-label="Cambios en tu caja">
        {cambios.map((r) => (
          <li key={r.id}>
            {r.estado === 'retirado'
              ? `${r.nombre} ya no está en el catálogo. Lo sacamos del total.`
              : `${r.nombre} ahora cuesta ${dinero(r.precioCentavos)}.`}
          </li>
        ))}
      </ul>
      <div className={css.chat}>
        <p className={css.quien}>
          <Mero pose="frente" />
          Mero<span>{telefonoVisible()}</span>
        </p>
        <p className={css.burbuja}>{conCodigo(mensaje, envio.codigo)}</p>
      </div>
      <div className={css.pago}>
        <EnlaceWhatsapp
          className={`${boton.boton} ${css.ancho}`}
          mensaje={mensaje}
          registro={{ via: 'caja', lineas: vigentes.map(({ id, cantidad }) => ({ id, cantidad })) }}
          envio={envio}
          alAbrir={marcarAbierto}
        >
          Abrir WhatsApp
        </EnlaceWhatsapp>
        <p className={css.nota}>Se abre el chat con el mensaje escrito. Solo te falta enviarlo.</p>
      </div>
    </>
  )
}
