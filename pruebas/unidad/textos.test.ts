import { readdirSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

const sinComentarios = (codigo: string) =>
  codigo.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1')

/** Los textos son impersonales; estas palabras no se usan para hablar del catálogo. */
const PROHIBIDO =
  /(?<!\p{L})(vos|tú|tus?|te|podés|tenés|querés|debés|escribí|elegí|escogé|revisá|guardá|tocá|hacé|intentá|puedes|tienes|quieres|debes|cazar|cazamos|quincena|quincenal)(?!\p{L})/iu

test('los textos del panel son impersonales', () => {
  const archivos = ['src/componentes/panel', 'src/app/panel'].flatMap((carpeta) =>
    readdirSync(carpeta, { recursive: true, encoding: 'utf8' })
      .filter((f) => /\.tsx?$/.test(f))
      .map((f) => `${carpeta}/${f}`),
  )
  expect(archivos.length).toBeGreaterThan(50)
  const faltas = archivos.flatMap((f) => {
    const hallado = PROHIBIDO.exec(sinComentarios(readFileSync(f, 'utf8')))
    return hallado ? [`${f}: ${hallado[0]}`] : []
  })
  expect(faltas).toEqual([])
})
