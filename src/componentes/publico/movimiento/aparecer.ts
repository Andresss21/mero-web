import gsap from 'gsap'

const SUAVE = { duration: 1, ease: 'expo.out' }

/**
 * Un título sube y se angosta hasta su ancho normal al entrar en pantalla. Mientras está ancho puede
 * ocupar un renglón de más: conserva su alto para no mover lo que sigue.
 */
export const aparecer = (titulo: HTMLElement) =>
  gsap
    .timeline({ scrollTrigger: { trigger: titulo, start: 'top 90%' } })
    .set(titulo, { height: () => titulo.offsetHeight, immediateRender: false }, 0)
    .from(titulo, { opacity: 0, y: 50, ...SUAVE, immediateRender: true }, 0)
    .from(titulo, { fontStretch: '150%', ...SUAVE, immediateRender: false }, 0)
    .set(titulo, { clearProps: 'height' })
