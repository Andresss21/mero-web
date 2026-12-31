import matter from 'matter-js'
import { afterEach, expect, test, vi } from 'vitest'
import { crearMundo } from '@/componentes/publico/pedido/mundo'

afterEach(() => vi.restoreAllMocks())

const ANCHO = 800
const ALTO = 560
const PISO = ALTO * 0.665
/** Avanza `segundos` a tantos cuadros por segundo. */
function correr(mundo: ReturnType<typeof crearMundo>, hz: number, segundos: number, cada?: () => void) {
  for (let i = 0; i < hz * segundos; i++) {
    mundo.avanzar(1000 / hz)
    cada?.()
  }
}

test('las piezas caen en el mismo tiempo en cualquier pantalla', () => {
  vi.spyOn(Math, 'random').mockReturnValue(0.5)
  const tiempos = [30, 60, 90, 120, 144].map((hz) => {
    const mundo = crearMundo(matter, ANCHO, ALTO)
    const pieza = mundo.soltar(180, 180)
    let cuadros = 0
    let llego = 0
    correr(mundo, hz, 2, () => {
      cuadros++
      if (!llego && pieza.bounds.max.y >= PISO - 2) llego = (cuadros * 1000) / hz
    })
    return llego
  })
  expect(Math.min(...tiempos)).toBeGreaterThan(300)
  // La diferencia es menor que un cuadro a 30 Hz.
  expect(Math.max(...tiempos) - Math.min(...tiempos)).toBeLessThan(34)
})

test('doce piezas quedan dentro de la caja, también después de sacudirla y de cambiar el tamaño', () => {
  const mundo = crearMundo(matter, ANCHO, ALTO)
  const piezas = Array.from({ length: 12 }, () => mundo.soltar(180, 130))
  const adentro = (ancho: number, alto: number) => {
    for (const { position: p } of piezas) {
      expect(p.x).toBeGreaterThan(ancho * 0.195)
      expect(p.x).toBeLessThan(ancho * 0.775)
      expect(p.y).toBeLessThan(alto * 0.665)
    }
  }
  correr(mundo, 60, 5)
  adentro(ANCHO, ALTO)
  mundo.sacudir()
  correr(mundo, 60, 5)
  adentro(ANCHO, ALTO)
  mundo.medir(ANCHO / 2, ALTO / 2)
  correr(mundo, 60, 3)
  adentro(ANCHO / 2, ALTO / 2)
})

test('al quitar una pieza, la de arriba cae', () => {
  vi.spyOn(Math, 'random').mockReturnValue(0.5)
  const mundo = crearMundo(matter, ANCHO, ALTO)
  const abajo = mundo.soltar(200, 120)
  correr(mundo, 60, 2)
  const arriba = mundo.soltar(200, 120)
  correr(mundo, 60, 2)
  const antes = arriba.position.y
  mundo.quitar(abajo)
  correr(mundo, 60, 2)
  expect(arriba.position.y).toBeGreaterThan(antes + 80)
})
