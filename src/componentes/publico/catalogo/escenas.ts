/** Desde dónde llega una pieza, en % de la imagen, y con qué giro, en grados. */
export type Caida = { x?: number; y?: number; giro: number; escala?: number }

// Los archivos están en `public/publico/escenas/`. Todas las capas miden 1200 × 1100 y encajan entre sí.
type Escena = {
  base: string
  /** En el orden en que caen, que también es del fondo al frente. */
  piezas: (Caida & { archivo: string })[]
  /** Todo en su lugar y encendido. Sin ella, quedan la base y las piezas. */
  final?: string
  /** De 200 × 160, para la cinta. */
  miniatura: string
  /** Dónde está lo principal, en % de la imagen. Siempre se ve completo, sea cual sea el panel. */
  foco: { arriba: number; abajo: number; izquierda: number; derecha: number }
}

/** Una por categoría de la base. Una prueba falla si falta alguna. */
export const escenas: Record<string, Escena> = {
  procesadores: {
    base: 'zocalo',
    piezas: [{ archivo: 'cpu', y: -115, giro: -26, escala: 1.35 }],
    miniatura: 't_cpu',
    foco: { arriba: 21, abajo: 69, izquierda: 5, derecha: 99 },
  },
  graficas: {
    base: 'gpu_0',
    piezas: [{ archivo: 'gpu_p1', y: -100, giro: -11, escala: 1.18 }],
    final: 'gpu_fin',
    miniatura: 't_gpu',
    foco: { arriba: 29, abajo: 67, izquierda: 5, derecha: 94 },
  },
  placas: {
    base: 'placas_0',
    piezas: [{ archivo: 'placas_p1', y: -100, giro: 9, escala: 1.2 }],
    final: 'placas_fin',
    miniatura: 't_placas',
    foco: { arriba: 26, abajo: 82, izquierda: 5, derecha: 95 },
  },
  memoria: {
    base: 'ram_0',
    piezas: [
      { archivo: 'ram_p1', y: -90, giro: -5 },
      { archivo: 'ram_p2', y: -90, giro: 5 },
      { archivo: 'ram_p3', x: 100, giro: 8 },
    ],
    final: 'ram_fin',
    miniatura: 't_ram',
    foco: { arriba: 24, abajo: 78, izquierda: 7, derecha: 93 },
  },
  monitores: {
    base: 'monitores_0',
    piezas: [{ archivo: 'monitores_p1', y: -105, giro: 7 }],
    final: 'monitores_fin',
    miniatura: 't_monitores',
    foco: { arriba: 18, abajo: 84, izquierda: 4, derecha: 89 },
  },
  perifericos: {
    base: 'perifericos_0',
    piezas: [
      { archivo: 'perifericos_p1', y: -70, giro: -14 },
      { archivo: 'perifericos_p2', y: -78, giro: 9 },
      { archivo: 'perifericos_p3', y: -70, giro: -7 },
      { archivo: 'perifericos_p4', y: -80, giro: 12 },
      { archivo: 'perifericos_p5', x: 100, giro: 4 },
    ],
    final: 'perifericos_fin',
    miniatura: 't_perifericos',
    foco: { arriba: 28, abajo: 85, izquierda: 8, derecha: 89 },
  },
  gabinetes: {
    base: 'gabinetes_0',
    piezas: [
      { archivo: 'gabinetes_p1', y: -85, giro: -20 },
      { archivo: 'gabinetes_p2', y: -85, giro: 20 },
      { archivo: 'gabinetes_p3', y: -100, giro: -6, escala: 1.12 },
    ],
    final: 'gabinetes_fin',
    miniatura: 't_gabinetes',
    foco: { arriba: 18, abajo: 88, izquierda: 4, derecha: 96 },
  },
  redes: {
    base: 'redes_0',
    piezas: [
      { archivo: 'redes_p1', y: -110, giro: -8 },
      { archivo: 'redes_p2', y: -110, giro: 10 },
    ],
    final: 'redes_fin',
    miniatura: 't_redes',
    foco: { arriba: 21, abajo: 77, izquierda: 15, derecha: 90 },
  },
}

export const rutaDeEscena = (archivo: string) => `/publico/escenas/${archivo}.webp`
