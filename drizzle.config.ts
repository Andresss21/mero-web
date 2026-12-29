import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  dialect: 'postgresql',
  schema: ['./src/modulos/*/esquema.ts', './src/lecturas/esquema.ts'],
  out: './drizzle',
})
