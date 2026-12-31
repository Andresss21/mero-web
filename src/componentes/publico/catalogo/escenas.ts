type Escena = {
  /** Archivos de `public/publico/escenas/`, de 1200 × 1100, del fondo al frente. */
  capas: string[]
  /** De 200 × 160, para la cinta. */
  miniatura: string
  /** Dónde está lo principal, en % de la imagen. Siempre se ve completo, sea cual sea el panel. */
  foco: { arriba: number; abajo: number; izquierda: number; derecha: number }
}

/** Una por categoría de la base. Una prueba falla si falta alguna. */
export const escenas: Record<string, Escena> = {
  procesadores: {
    capas: ['zocalo', 'cpu'],
    miniatura: 't_cpu',
    foco: { arriba: 21, abajo: 69, izquierda: 5, derecha: 99 },
  },
  graficas: {
    capas: ['gpu_fin'],
    miniatura: 't_gpu',
    foco: { arriba: 29, abajo: 67, izquierda: 5, derecha: 94 },
  },
  placas: {
    capas: ['placas_fin'],
    miniatura: 't_placas',
    foco: { arriba: 26, abajo: 82, izquierda: 5, derecha: 95 },
  },
  memoria: {
    capas: ['ram_fin'],
    miniatura: 't_ram',
    foco: { arriba: 24, abajo: 78, izquierda: 7, derecha: 93 },
  },
  monitores: {
    capas: ['monitores_fin'],
    miniatura: 't_monitores',
    foco: { arriba: 18, abajo: 84, izquierda: 4, derecha: 89 },
  },
  perifericos: {
    capas: ['perifericos_fin'],
    miniatura: 't_perifericos',
    foco: { arriba: 28, abajo: 85, izquierda: 8, derecha: 89 },
  },
  gabinetes: {
    capas: ['gabinetes_fin'],
    miniatura: 't_gabinetes',
    foco: { arriba: 18, abajo: 88, izquierda: 4, derecha: 96 },
  },
  redes: {
    capas: ['redes_fin'],
    miniatura: 't_redes',
    foco: { arriba: 21, abajo: 77, izquierda: 15, derecha: 90 },
  },
}

export const rutaDeEscena = (archivo: string) => `/publico/escenas/${archivo}.webp`
