/**
 * Con el teclado, trae al centro lo que recibe el foco en una fila que se desliza: el navegador solo
 * asoma su orilla. Devuelve cómo dejar de hacerlo.
 */
export function seguirFoco(fila: HTMLElement) {
  const centrar = ({ target }: FocusEvent) => {
    const elemento = target as HTMLElement
    if (elemento.matches(':focus-visible')) elemento.scrollIntoView({ inline: 'center', block: 'nearest' })
  }
  fila.addEventListener('focusin', centrar)
  return () => fila.removeEventListener('focusin', centrar)
}
