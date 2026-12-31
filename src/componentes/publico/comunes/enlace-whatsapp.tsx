import { enlaceWhatsapp } from '@/compartido/funciones/whatsapp'

type Props = { mensaje: string; className?: string; children: React.ReactNode }

/** Un enlace normal: abre WhatsApp aunque falle todo lo demás. */
export const EnlaceWhatsapp = ({ mensaje, className, children }: Props) => (
  <a className={className} href={enlaceWhatsapp(mensaje)} target="_blank" rel="noopener">
    {children}
  </a>
)
