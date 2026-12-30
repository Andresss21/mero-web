import { defineConfig } from '@playwright/test'

// El sitio compilado, con una base desechable. Usa el Edge que trae Windows.
export default defineConfig({
  testDir: 'pruebas/sitio',
  globalSetup: './pruebas/sitio/preparar.ts',
  workers: 1,
  reporter: 'line',
  use: { channel: 'msedge', baseURL: 'http://localhost:3100' },
})
