// pnpm datos:ejemplo [--produccion]            agrega lo que falte
// pnpm datos:ejemplo --renovar [--produccion]  pone al día las fechas; conviene antes de presentar
// pnpm datos:ejemplo --reiniciar               borra todo lo del catálogo y vuelve a cargar; nunca en producción
import { parseArgs } from 'node:util'

const { values: opciones } = parseArgs({
  options: {
    produccion: { type: 'boolean' },
    renovar: { type: 'boolean' },
    reiniciar: { type: 'boolean' },
  },
})
if (opciones.produccion && opciones.reiniciar) throw new Error('En producción no se borra nada.')
process.loadEnvFile(opciones.produccion ? '.env.produccion' : '.env.local')

// Después de cargar las variables: el módulo las lee al importarse.
const { cargar, renovar, vaciar } = await import('./ejemplo/cargar')

if (opciones.reiniciar) await vaciar()
if (opciones.renovar) {
  await renovar()
  console.log('Fechas al día.')
} else console.log(`Productos agregados: ${await cargar()}`)
if (opciones.produccion)
  console.log('La página lo muestra al publicar de nuevo, o al guardar algo en el dashboard.')
process.exit()
