import { defineConfig } from '@playwright/test'

// El sitio compilado, con una base desechable. Usa el Edge que trae Windows.
// `pnpm probar:sitio --project publico` (o `panel`) corre solo esa parte mientras se trabaja.
const PUBLICO = /(sitio|pedido)\.spec\.ts$/

export default defineConfig({
  testDir: 'pruebas/sitio',
  globalSetup: './pruebas/sitio/preparar.ts',
  workers: 1,
  reporter: 'line',
  projects: [
    { name: 'publico', testMatch: PUBLICO },
    { name: 'panel', testIgnore: PUBLICO },
  ],
  use: { channel: 'msedge', baseURL: 'http://localhost:3100' },
})
