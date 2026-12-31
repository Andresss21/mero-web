/**
 * Cambia la dirección sin pedir nada al servidor. Avisa con `hashchange`, que el navegador solo envía
 * en sus propias navegaciones. Pasa por `history`, que Next.js vigila: un `#` nativo dejaría entradas
 * que «atrás» no sabría recuperar.
 */
export function cambiarDireccion(href: string, modo: 'sumar' | 'reemplazar') {
  if (modo === 'sumar') history.pushState(null, '', href)
  else history.replaceState(null, '', href)
  dispatchEvent(new HashChangeEvent('hashchange'))
}
