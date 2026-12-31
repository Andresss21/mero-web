import gsap from 'gsap'

/** Un título sube y se angosta hasta su ancho normal al entrar en pantalla. */
export const aparecer = (titulo: Element) =>
  gsap.from(titulo, {
    fontStretch: '150%',
    opacity: 0,
    y: 50,
    duration: 1,
    ease: 'expo.out',
    scrollTrigger: { trigger: titulo, start: 'top 90%' },
  })
