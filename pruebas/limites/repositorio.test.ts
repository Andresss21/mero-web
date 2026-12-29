import { execSync } from 'node:child_process'
import { readFileSync, existsSync } from 'node:fs'
import { expect, test } from 'vitest'

// El repositorio es público: lo que entra a git no se puede recoger después.
const archivos = execSync('git ls-files --cached --others --exclude-standard', { encoding: 'utf8' })
  .split('\n')
  .filter((a) => a && existsSync(a) && !/\.(png|jpe?g|webp|avif|ico|woff2?|mp4|glb)$|pnpm-lock/.test(a))
const lineas = archivos.flatMap((a) =>
  readFileSync(a, 'utf8')
    .split('\n')
    .map((texto, i) => ({ donde: `${a}:${i + 1}`, texto })),
)
const donde = (patron: RegExp) => lineas.filter((l) => patron.test(l.texto)).map((l) => l.donde)

test('ningún documento interno ni archivo de claves entra a git', () => {
  expect(
    archivos.filter((a) => /^docs\//.test(a) || (/(^|\/)\.env/.test(a) && a !== '.env.ejemplo')),
  ).toEqual([])
})

test('no hay teléfonos de El Salvador, salvo el de muestra', () => {
  expect(donde(/(?<![\w-])(?!7000-?0000)[267]\d{3}-\d{4}(?![\w-])|\b503(?!70000000)[267]\d{7}\b/)).toEqual([])
})

test('no hay correos personales', () => {
  expect(donde(/[\w.+-]+@(gmail|hotmail|outlook|yahoo|icloud)\.\w+/)).toEqual([])
})

test('no hay conexiones ni claves escritas', () => {
  expect(donde(/postgres(ql)?:\/\/[^\s:]+:[^\s@$]+@(?!localhost|127\.0\.0\.1)/)).toEqual([])
  expect(donde(/\b(npg_|vercel_blob_rw_|ghp_|github_pat_)\w{8,}/)).toEqual([])
})
