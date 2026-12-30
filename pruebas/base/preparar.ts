import type { TestProject } from 'vitest/node'
import { postgresDesechable } from '../postgres'

declare module 'vitest' {
  export interface ProvidedContext {
    conexion: { puerto: number; clave: string }
  }
}

/** Cada archivo de pruebas copia la plantilla. */
export default async function preparar(proyecto: TestProject) {
  const { puerto, clave, cerrar } = await postgresDesechable()
  proyecto.provide('conexion', { puerto, clave })
  return cerrar
}
