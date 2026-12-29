// Revisión local. Corre todo a la vez y muestra solo lo que falla. Meta: menos de 30 segundos.
import { spawn } from 'node:child_process'

const tareas = {
  formato: 'prettier --check . --log-level warn',
  reglas: 'eslint . --cache --cache-location node_modules/.cache/eslint --max-warnings 0',
  tipos: 'next typegen && tsc --noEmit',
  modulos: 'depcruise src --config .dependency-cruiser.cjs --output-type err',
  pruebas: 'vitest run --project rapidas',
}

const inicio = performance.now()
const segundos = (desde) => `${((performance.now() - desde) / 1000).toFixed(1)} s`

const correr = ([nombre, comando]) =>
  new Promise((listo) => {
    const desde = performance.now()
    let salida = ''
    const proceso = spawn(comando, { shell: true, env: { ...process.env, FORCE_COLOR: '1' } })
    proceso.stdout.on('data', (d) => (salida += d))
    proceso.stderr.on('data', (d) => (salida += d))
    proceso.on('close', (codigo) => {
      console.log(`${codigo === 0 ? 'bien ' : 'FALLA'}  ${nombre.padEnd(8)} ${segundos(desde)}`)
      listo({ nombre, codigo, salida })
    })
  })

const fallas = (await Promise.all(Object.entries(tareas).map(correr))).filter((r) => r.codigo !== 0)
for (const f of fallas) console.log(`\n--- ${f.nombre} ---\n${f.salida}`)
console.log(`\n${fallas.length ? `Fallaron ${fallas.length}` : 'Todo bien'} en ${segundos(inicio)}`)
process.exitCode = fallas.length ? 1 : 0
