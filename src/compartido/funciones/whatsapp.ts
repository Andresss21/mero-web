/** Código de país y número, sin signos. Next.js la incluye en la página: es pública por naturaleza. */
const numero = process.env.NEXT_PUBLIC_WHATSAPP ?? ''

export const enlaceWhatsapp = (mensaje: string) =>
  `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`

/** `50370000000` se lee `7000-0000`. */
export const telefonoVisible = () => numero.replace(/^503(\d{4})(\d{4})$/, '$1-$2')
