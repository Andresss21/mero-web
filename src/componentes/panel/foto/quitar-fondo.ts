/** `limpia`: ya venía sin fondo. `entera`: no se pudo separar y los píxeles quedan como estaban. */
export type Resultado = 'limpia' | 'quitada' | 'entera'

/** Suma de las diferencias de rojo, verde y azul para que dos colores cuenten como el mismo. */
const PARECIDO = 42

function porElBorde(ancho: number, alto: number, hacer: (i: number) => void) {
  for (let x = 0; x < ancho; x++) {
    hacer(x)
    hacer((alto - 1) * ancho + x)
  }
  for (let y = 0; y < alto; y++) {
    hacer(y * ancho)
    hacer(y * ancho + ancho - 1)
  }
}

function porLosVecinos(i: number, ancho: number, alto: number, hacer: (i: number) => void) {
  const x = i % ancho
  if (x) hacer(i - 1)
  if (x < ancho - 1) hacer(i + 1)
  if (i >= ancho) hacer(i - ancho)
  if (i < ancho * (alto - 1)) hacer(i + ancho)
}

/**
 * Vuelve transparente el fondo, si es de un solo color: parte de los bordes y avanza por lo parecido, así que
 * no toca ese color dentro del producto. Con un fondo variado no lo intenta: mejor la foto entera que un
 * recorte a medias. Cambia `pixeles` (rojo, verde, azul y opacidad de cada uno).
 */
export function quitarFondo(pixeles: Uint8ClampedArray, ancho: number, alto: number): Resultado {
  const total = ancho * alto
  const borde: number[] = []
  porElBorde(ancho, alto, (i) => borde.push(i))
  if (borde.filter((i) => pixeles[i * 4 + 3]! < 10).length > borde.length * 0.1) return 'limpia'

  const [rojo, verde, azul] = [0, 1, 2].map(
    (canal) => borde.map((i) => pixeles[i * 4 + canal]!).sort((a, b) => a - b)[borde.length >> 1]!,
  ) as [number, number, number]
  const distancia = (i: number) =>
    Math.abs(pixeles[i * 4]! - rojo) +
    Math.abs(pixeles[i * 4 + 1]! - verde) +
    Math.abs(pixeles[i * 4 + 2]! - azul)
  if (borde.filter((i) => distancia(i) < PARECIDO).length < borde.length * 0.9) return 'entera'

  const esFondo = new Uint8Array(total)
  const pendientes: number[] = []
  const revisar = (i: number) => {
    if (esFondo[i] || distancia(i) >= PARECIDO) return
    esFondo[i] = 1
    pendientes.push(i)
  }
  borde.forEach(revisar)
  let quitados = 0
  while (pendientes.length) {
    quitados++
    porLosVecinos(pendientes.pop()!, ancho, alto, revisar)
  }
  // Casi nada o casi todo: no era un fondo.
  if (quitados < total * 0.04 || quitados > total * 0.97) return 'entera'

  for (let i = 0; i < total; i++) {
    if (esFondo[i]) {
      pixeles[i * 4 + 3] = 0
      continue
    }
    let enElFilo = false
    porLosVecinos(i, ancho, alto, (vecino) => (enElFilo ||= esFondo[vecino] === 1))
    // El filo mezcla producto y fondo: cuanto más se parece al fondo, más transparente.
    if (enElFilo) pixeles[i * 4 + 3] = Math.round((distancia(i) / 120) * 255)
  }
  return 'quitada'
}

/** El rectángulo más chico que contiene lo visible. Sin esto, los márgenes achicarían el producto en la caja. */
export function limites(pixeles: Uint8ClampedArray, ancho: number, alto: number) {
  let [x0, y0, x1, y1] = [ancho, alto, -1, -1]
  for (let i = 0; i < ancho * alto; i++) {
    if (pixeles[i * 4 + 3]! < 10) continue
    const x = i % ancho
    const y = (i - x) / ancho
    x0 = Math.min(x0, x)
    x1 = Math.max(x1, x)
    y0 = Math.min(y0, y)
    y1 = y
  }
  return x1 < 0 ? { x: 0, y: 0, ancho, alto } : { x: x0, y: y0, ancho: x1 - x0 + 1, alto: y1 - y0 + 1 }
}
