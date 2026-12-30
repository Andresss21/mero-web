import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

const alias = {
  '@': fileURLToPath(new URL('./src', import.meta.url)),
  // Next.js lo resuelve al compilar; en las pruebas no hay navegador del que protegerse.
  'server-only': fileURLToPath(new URL('./pruebas/vacio.ts', import.meta.url)),
}

export default defineConfig({
  test: {
    projects: [
      {
        resolve: { alias },
        test: { name: 'rapidas', include: ['pruebas/unidad/**/*.test.ts', 'pruebas/limites/**/*.test.ts'] },
      },
      {
        resolve: { alias },
        test: {
          name: 'base',
          include: ['pruebas/base/**/*.test.ts'],
          globalSetup: 'pruebas/base/preparar.ts',
          // Con varias suites a la vez, copiar la plantilla puede tardar.
          hookTimeout: 60_000,
        },
      },
    ],
  },
})
