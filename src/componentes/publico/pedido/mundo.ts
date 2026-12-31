import type { Body } from 'matter-js'

type Matter = typeof import('matter-js')

const PASO = 1000 / 60
/** Tras una pausa larga del navegador no se recupera todo el tiempo perdido. */
const MAXIMO_POR_CUADRO = 100
const MURO = 80

// Por dónde pasan el piso y los lados de la caja en la imagen, como parte de su tamaño.
const PISO = 0.665
const IZQUIERDA = 0.195
const DERECHA = 0.775

const alAzar = (desde: number, hasta: number) => desde + Math.random() * (hasta - desde)

/** La física de las piezas dentro de la caja. Las medidas van en píxeles y el tiempo en milisegundos. */
export function crearMundo(m: Matter, anchoInicial: number, altoInicial: number) {
  const motor = m.Engine.create({ gravity: { x: 0, y: 1.7, scale: 0.001 } })
  const piezas = new Set<Body>()
  let ancho = anchoInicial
  let alto = altoInicial
  let muros: Body[] = []
  let pendiente = 0

  const levantarMuros = () => {
    const fijo = { isStatic: true, friction: 0.6 }
    m.Composite.remove(motor.world, muros)
    muros = [
      m.Bodies.rectangle(ancho / 2, alto * PISO + MURO / 2, ancho * 2, MURO, fijo),
      m.Bodies.rectangle(ancho * IZQUIERDA - MURO / 2, -alto, MURO, alto * 4, fijo),
      m.Bodies.rectangle(ancho * DERECHA + MURO / 2, -alto, MURO, alto * 4, fijo),
    ]
    m.Composite.add(motor.world, muros)
  }
  levantarMuros()

  return {
    /** Suelta una pieza por encima de la caja. */
    soltar(anchoPieza: number, altoPieza: number) {
      // Un poco menos que la foto, que tiene orilla.
      const pieza = m.Bodies.rectangle(
        ancho * alAzar(0.34, 0.62),
        -altoPieza,
        anchoPieza * 0.92,
        altoPieza * 0.92,
        { restitution: 0.22, friction: 0.6, density: 0.002, angle: alAzar(-0.55, 0.55) },
      )
      m.Body.setAngularVelocity(pieza, alAzar(-0.06, 0.06))
      m.Composite.add(motor.world, pieza)
      piezas.add(pieza)
      return pieza
    },
    quitar(pieza: Body) {
      m.Composite.remove(motor.world, pieza)
      piezas.delete(pieza)
    },
    sacudir() {
      for (const pieza of piezas) {
        m.Body.setVelocity(pieza, { x: alAzar(-5.5, 5.5), y: alAzar(-19, -12) })
        m.Body.setAngularVelocity(pieza, alAzar(-0.125, 0.125))
      }
    },
    medir(nuevoAncho: number, nuevoAlto: number) {
      const escala = nuevoAncho / ancho
      ancho = nuevoAncho
      alto = nuevoAlto
      levantarMuros()
      for (const pieza of piezas) {
        m.Body.scale(pieza, escala, escala)
        m.Body.setPosition(pieza, { x: pieza.position.x * escala, y: pieza.position.y * escala })
      }
    },
    /**
     * Avanza siempre en pasos iguales: así las piezas caen igual a 60 que a 120 Hz. Devuelve qué parte del
     * próximo paso ya transcurrió, para dibujar entre uno y otro.
     */
    avanzar(ms: number) {
      pendiente += Math.min(ms, MAXIMO_POR_CUADRO)
      for (; pendiente >= PASO; pendiente -= PASO) m.Engine.update(motor, PASO)
      return pendiente / PASO
    },
  }
}
