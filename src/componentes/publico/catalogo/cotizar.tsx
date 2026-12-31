import { EnlaceWhatsapp } from '../comunes/enlace-whatsapp'
import { Mero } from '../comunes/mero'
import type { DatosDeConsulta } from '../mensajes/registrar'
import css from './cotizar.module.css'

type Props = { titulo: string; texto: string; mensaje: string; registro: DatosDeConsulta }

/** La tarjeta que ofrece cotizar lo que no está en el catálogo. */
export const Cotizar = ({ titulo, texto, mensaje, registro }: Props) => (
  <EnlaceWhatsapp className={css.cotizar} mensaje={mensaje} registro={registro}>
    <h3>{titulo}</h3>
    <p>{texto}</p>
    <Mero pose="hola" />
  </EnlaceWhatsapp>
)
