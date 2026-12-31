import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test, vi } from 'vitest'
import type { Metricas } from '@/compartido/tipos/panel'
import { VistaDeMetricas } from '@/componentes/panel/metricas/metricas'
import { describirMensaje, presupuesto, textoDeSemana } from '@/componentes/panel/metricas/textos'

test('la semana dice los dos meses solo si cambia', () => {
  expect(textoDeSemana('2026-12-07')).toBe('7 a 13 dic')
  expect(textoDeSemana('2026-11-30')).toBe('30 nov a 6 dic')
  expect(textoDeSemana('2026-12-28')).toBe('28 dic a 3 ene')
})

test('el presupuesto cerrado va sin centavos', () => {
  expect(presupuesto(70000)).toBe('$700')
  expect(presupuesto(70050)).toBe('$700.50')
})

const vacio = {
  codigo: 'M-22222',
  creadaEn: '',
  totalCentavos: null,
  productos: [],
  busca: null,
  uso: null,
  montoCentavos: null,
  categoriaId: null,
  termino: null,
}
const monitores = {
  id: 'monitores',
  nombre: 'Monitores',
  nombreCorto: '',
  frase: '',
  anchoCajaInicial: 20,
  activa: true,
}
test.each([
  [
    {
      via: 'caja' as const,
      productos: [
        { nombre: 'A', cantidad: 2 },
        { nombre: 'B', cantidad: 1 },
      ],
    },
    'A ×2, B',
  ],
  [
    { via: 'presupuesto' as const, busca: 'una PC completa', uso: 'jugar', montoCentavos: 70000 },
    'Una PC completa para jugar, $700',
  ],
  // Lo que parecía un dato personal no se guardó.
  [{ via: 'presupuesto' as const }, 'Sin detalles'],
  [{ via: 'otro_modelo' as const, termino: 'laptop' }, 'Buscó «laptop»'],
  [{ via: 'otro_modelo' as const, categoriaId: 'monitores' }, 'Monitores'],
  [{ via: 'contacto' as const }, 'Sin producto escogido'],
])('%j se resume', (mensaje, texto) =>
  expect(describirMensaje({ ...vacio, ...mensaje }, [monitores])).toBe(texto),
)

vi.mock('@/componentes/panel/marco/panel', () => ({
  usePanel: () => ({ datos: { productos: [], categorias: [] }, ahora: 0, puede: () => true }),
}))

test('sin datos, cada bloque lo dice y no se ofrece rotar', () => {
  const nada: Metricas = {
    semanas: ['2026-12-07', '2026-12-14', '2026-12-21', '2026-12-28'].map((inicio) => ({
      inicio,
      mensajes: 0,
    })),
    vias: [],
    cajas: { iniciadas: 0, terminadas: 0, porcentaje: null },
    noEncuentran: [],
    masPedidos: [],
    sinConsultas: [],
    presupuesto: { usos: [], montoMasFrecuente: null },
    ultimos: [],
  }
  const html = renderToStaticMarkup(createElement(VistaDeMetricas, { metricas: nada }))
  for (const texto of [
    'Ningún mensaje en cuatro semanas',
    'Todavía no hay mensajes.',
    'Nadie agregó productos a la caja en cuatro semanas.',
    'Todas las búsquedas del catálogo tuvieron resultado.',
    'Todavía no hay pedidos desde la caja.',
    'No hay productos en catálogo.',
    'Todavía no hay pedidos por presupuesto.',
  ])
    expect(html).toContain(texto)
  expect(html).not.toMatch(/Marcarlos|NaN|null|undefined/)
})
