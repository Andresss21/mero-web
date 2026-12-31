type Escena = {
  /** Archivos de `public/publico/escenas/`, de 1200 × 1100, del fondo al frente. */
  capas: string[]
  /** De 200 × 160, para la cinta. */
  miniatura: string
  /** Cuánto baja la imagen, en % del alto, cuando el estante ocupa una sola fila. */
  bajada?: number
}

/** Una por categoría de la base. Una prueba falla si falta alguna. */
export const escenas: Record<string, Escena> = {
  procesadores: { capas: ['zocalo', 'cpu'], miniatura: 't_cpu' },
  graficas: { capas: ['gpu_fin'], miniatura: 't_gpu' },
  placas: { capas: ['placas_fin'], miniatura: 't_placas' },
  memoria: { capas: ['ram_fin'], miniatura: 't_ram', bajada: 28 },
  monitores: { capas: ['monitores_fin'], miniatura: 't_monitores', bajada: 32 },
  perifericos: { capas: ['perifericos_fin'], miniatura: 't_perifericos' },
  gabinetes: { capas: ['gabinetes_fin'], miniatura: 't_gabinetes', bajada: 22 },
  redes: { capas: ['redes_fin'], miniatura: 't_redes' },
}

export const rutaDeEscena = (archivo: string) => `/publico/escenas/${archivo}.webp`
