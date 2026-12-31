import { expect, type Locator } from '@playwright/test'

/** Medida tomada del diseño, en píxeles: `[x, y, ancho, alto]`. `null` o ausente: depende del contenido. */
export type Caja = (number | null)[]

/** Compara la posición y el tamaño de cada parte con el diseño. `desde`: la esquina de referencia. */
export async function comparar(
  esperado: Record<string, Caja>,
  partes: Record<string, Locator>,
  desde?: Locator,
) {
  await expect(async () => {
    const origen = (await desde?.boundingBox()) ?? { x: 0, y: 0 }
    const lejos: string[] = []
    for (const [parte, medidas] of Object.entries(esperado)) {
      const r = await partes[parte]!.boundingBox({ timeout: 1000 })
      if (!r) lejos.push(`${parte}: no se ve`)
      else
        medidas.forEach((v, i) => {
          const medido = [r.x - origen.x, r.y - origen.y, r.width, r.height][i]!
          if (v !== null && Math.abs(medido - v) > 1)
            lejos.push(`${parte} ${['x', 'y', 'ancho', 'alto'][i]}: ${(medido - v).toFixed(1)}`)
        })
    }
    // Lo que el diseño no muestra tampoco debe verse.
    for (const [parte, lugar] of Object.entries(partes))
      if (!esperado[parte] && (await lugar.isVisible())) lejos.push(`${parte}: sobra`)
    expect(lejos).toEqual([])
  }).toPass({ timeout: 5000 })
}
