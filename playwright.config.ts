import { defineConfig } from '@playwright/test'

// Usa el Edge que trae Windows: no hay que descargar otro navegador. Si `pnpm dev` ya corre, lo aprovecha.
// `PUERTO=3001` permite trabajar en dos copias del repositorio a la vez.
const puerto = process.env.PUERTO ?? '3000'
const origen = `http://localhost:${puerto}`

export default defineConfig({
  testDir: 'pruebas',
  testMatch: /[\\/](tarjetas|pagina)[\\/].+\.spec\.ts$/,
  fullyParallel: true,
  reporter: 'line',
  use: { channel: 'msedge', baseURL: origen, actionTimeout: 8000 },
  webServer: { command: `pnpm dev --port ${puerto}`, url: `${origen}/muestra`, reuseExistingServer: true },
})
