import gsap from 'gsap'

/** Lugar alrededor de la imagen, como parte de su tamaño. El mismo que deja `calcomania.module.css`. */
const MARGEN = 0.22

/** Dibuja la calcomanía mientras se desdobla sobre una línea que avanza en la dirección de `angulo`. */
export function pegar(
  imagen: HTMLImageElement,
  lienzo: HTMLCanvasElement,
  angulo: number,
  alTerminar: () => void,
) {
  const { naturalWidth: ancho, naturalHeight: alto } = imagen
  lienzo.width = ancho * (1 + 2 * MARGEN)
  lienzo.height = alto * (1 + 2 * MARGEN)
  const c = lienzo.getContext('2d')!
  const reverso = pintarReverso(imagen)
  const x = Math.cos((angulo * Math.PI) / 180)
  const y = Math.sin((angulo * Math.PI) / 180)
  // Entre qué distancias avanza la línea para recorrer las cuatro esquinas.
  const esquinas = [0, ancho * x, alto * y, ancho * x + alto * y]
  const desde = Math.min(...esquinas)
  const hasta = Math.max(...esquinas)

  const dibujar = (linea: number) => {
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.clearRect(0, 0, lienzo.width, lienzo.height)
    c.translate(ancho * MARGEN, alto * MARGEN)
    c.save()
    // Nada pasa de la línea: ni la parte pegada ni la que todavía está doblada encima.
    const lejos = 2 * (ancho + alto)
    c.beginPath()
    c.moveTo(linea * x - lejos * y, linea * y + lejos * x)
    c.lineTo(linea * x + lejos * y, linea * y - lejos * x)
    c.lineTo((linea - lejos) * x + lejos * y, (linea - lejos) * y - lejos * x)
    c.lineTo((linea - lejos) * x - lejos * y, (linea - lejos) * y + lejos * x)
    c.clip()
    c.drawImage(imagen, 0, 0, ancho, alto)

    // La parte doblada es el reverso, reflejado sobre la línea.
    c.shadowColor = 'rgb(20 30 50 / 0.38)'
    c.shadowBlur = 26
    c.shadowOffsetX = -9 * x
    c.shadowOffsetY = -9 * y
    c.transform(1 - 2 * x * x, -2 * x * y, -2 * x * y, 1 - 2 * y * y, 2 * linea * x, 2 * linea * y)
    c.drawImage(reverso, 0, 0)
    c.shadowColor = 'transparent'

    // Luz sobre el doblez.
    const largo = Math.min(ancho, alto) * 0.34
    const luz = c.createLinearGradient(linea * x, linea * y, (linea + largo) * x, (linea + largo) * y)
    luz.addColorStop(0, 'rgb(60 85 105 / 0.62)')
    luz.addColorStop(0.12, 'rgb(150 175 190 / 0.34)')
    luz.addColorStop(0.3, 'rgb(255 255 255 / 0)')
    luz.addColorStop(0.62, 'rgb(120 145 165 / 0.1)')
    luz.addColorStop(1, 'rgb(120 145 165 / 0.24)')
    c.globalCompositeOperation = 'source-atop'
    c.fillStyle = luz
    c.fillRect(0, 0, ancho, alto)
    c.restore()
  }

  const avance = { linea: desde }
  return gsap.to(avance, {
    linea: hasta,
    duration: 1.1,
    delay: 0.15,
    ease: 'power3.inOut',
    onUpdate: () => dibujar(avance.linea),
    onComplete: alTerminar,
  })
}

/** La silueta de la imagen, del color del papel. */
function pintarReverso(imagen: HTMLImageElement) {
  const lienzo = document.createElement('canvas')
  lienzo.width = imagen.naturalWidth
  lienzo.height = imagen.naturalHeight
  const c = lienzo.getContext('2d')!
  c.drawImage(imagen, 0, 0)
  c.globalCompositeOperation = 'source-in'
  c.fillStyle = '#f2f6f8'
  c.fillRect(0, 0, lienzo.width, lienzo.height)
  return lienzo
}
