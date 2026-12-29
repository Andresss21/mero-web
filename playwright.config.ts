import { defineConfig } from '@playwright/test'

// Usa el Edge que trae Windows: no hay que descargar otro navegador. Si `pnpm dev` ya corre, lo aprovecha.
export default defineConfig({
  testDir: 'pruebas/tarjetas',
  fullyParallel: true,
  reporter: 'line',
  use: { channel: 'msedge', baseURL: 'http://localhost:3000' },
  webServer: { command: 'pnpm dev', url: 'http://localhost:3000/muestra', reuseExistingServer: true },
})
