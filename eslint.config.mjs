import { defineConfig, globalIgnores } from 'eslint/config'
import next from 'eslint-config-next/core-web-vitals'
import typescript from 'eslint-config-next/typescript'

const sinEnv = {
  selector: "MemberExpression[object.name='process'][property.name='env']",
  message: 'Las variables se leen en src/infraestructura/variables.ts.',
}
const sinHtml = {
  selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
  message: 'React escapa los textos; insertar HTML abre la puerta a código ajeno.',
}
const sinEscribir = {
  selector:
    'CallExpression[callee.property.name=/^(insert|update|delete)$/][callee.object.name=/^(tx|base|db)$/]',
  message: 'Las lecturas solo consultan. Escribir es trabajo de un módulo.',
}

export default defineConfig([
  globalIgnores(['.next/**', 'docs/**', 'next-env.d.ts', 'drizzle/**']),
  ...next,
  ...typescript,
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/infraestructura/variables.ts', 'src/compartido/funciones/whatsapp.ts'],
    rules: { 'no-restricted-syntax': ['error', sinEnv, sinHtml] },
  },
  {
    files: ['src/lecturas/**/*.ts'],
    rules: { 'no-restricted-syntax': ['error', sinEnv, sinHtml, sinEscribir] },
  },
])
