import { createElement, type ComponentType } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test, vi } from 'vitest'
import { Ajustes } from '@/componentes/panel/ajustes/ajustes'
import { Descuentos } from '@/componentes/panel/descuentos/descuentos'
import { borradorDe } from '@/componentes/panel/ficha/borrador'
import { Ficha } from '@/componentes/panel/ficha/ficha'
import { PasoPrecio } from '@/componentes/panel/ficha/paso-precio'
import { Inicio } from '@/componentes/panel/inicio/inicio'
import { SECCIONES } from '@/componentes/panel/marco/secciones'
import { EditarLaPagina } from '@/componentes/panel/pagina/pagina'
import { Reglas } from '@/componentes/panel/reglas/reglas'
import { Rotar } from '@/componentes/panel/rotar/rotar'
import type { DatosPanel, ProductoDelPanel } from '@/compartido/tipos/panel'
import { PERMISOS, type Permiso } from '@/compartido/tipos/permisos'

const panel = vi.hoisted(() => ({ actual: null as unknown }))
vi.mock('@/componentes/panel/marco/panel', () => ({ usePanel: () => panel.actual }))
vi.mock('@/componentes/panel/marco/salida', () => ({
  useSalida: () => ({ registrar: () => () => {}, alNavegar: () => undefined }),
}))
vi.mock('@/componentes/panel/marco/avisos', () => ({ useAvisos: () => ({}) }))
vi.mock('next/navigation', () => ({ useRouter: () => ({}) }))
// Las acciones traen consigo la base y la sesión.
vi.mock('@/entradas/panel/general', () => ({ cambiarInventario: null }))
vi.mock('@/entradas/panel/marcas', () => ({ crearMarcas: null, editarMarca: null, borrarMarca: null }))
vi.mock('@/entradas/panel/precios', () => ({
  aplicarDescuento: null,
  quitarDescuento: null,
  guardarRegla: null,
  eliminarRegla: null,
}))
vi.mock('@/entradas/panel/productos', () => ({
  guardarProducto: null,
  ordenarCategoria: null,
  rotarProductos: null,
  guardarPortada: null,
}))

const producto: ProductoDelPanel = {
  id: 'p',
  version: 1,
  nombre: 'Monitor',
  marcaId: null,
  descripcion: '',
  categoriaId: 'monitores',
  foto: null,
  precioCentavos: 10000,
  descuento: { centavos: 1000, fin: null },
  color: 'azul',
  anchoCaja: 30,
  enCatalogo: true,
  posicion: 1,
  unidades: null,
  interno: { costoCentavos: 7313731, envioCentavos: 7313732, reglaId: 'r', valorPropio: null },
}
const completos: DatosPanel = {
  productos: [producto],
  marcas: [],
  categorias: [
    {
      id: 'monitores',
      nombre: 'Monitores',
      nombreCorto: 'Monitores',
      frase: '',
      anchoCajaInicial: 30,
      activa: true,
    },
  ],
  reglas: [
    {
      id: 'r',
      version: 1,
      nombre: 'Escondida',
      tipo: 'porcentaje',
      valor: 3000,
      valorPorProducto: false,
      incluyeEnvio: true,
      terminacion: 'exacta',
    },
  ],
  portada: ['p', null, null, null, null],
  inventarioActivo: false,
  permisos: [...PERMISOS],
}
// Lo mismo que envía `obtenerPanel` sin ese permiso.
const sinCostos: DatosPanel = {
  ...completos,
  productos: [{ ...producto, interno: null }],
  reglas: [],
  permisos: PERMISOS.filter((p) => p !== 'costos:leer'),
}

function dibujar<P extends object>(datos: DatosPanel, Pantalla: ComponentType<P>, props: P) {
  panel.actual = { datos, ahora: 0, puede: (p: Permiso) => datos.permisos.includes(p) }
  return renderToStaticMarkup(createElement(Pantalla, props))
}
const precio = (datos: DatosPanel) =>
  dibujar(datos, PasoPrecio, {
    b: borradorDe(datos.productos[0]!, datos),
    cambiar: () => {},
    error: () => undefined,
  })

const DE_COSTOS = /costo|proveedor|ganancia|envío|regla|escondida|73137/i

test('sin permiso de costos, ninguna pantalla los menciona', () => {
  const pantallas = {
    inicio: dibujar(sinCostos, Inicio, {}),
    página: dibujar(sinCostos, EditarLaPagina, {}),
    rotar: dibujar(sinCostos, Rotar, { salen: [] }),
    descuentos: dibujar(sinCostos, Descuentos, {}),
    ajustes: dibujar(sinCostos, Ajustes, {}),
    ficha: dibujar(sinCostos, Ficha, { producto: sinCostos.productos[0]! }),
    precio: precio(sinCostos),
  }
  for (const [nombre, html] of Object.entries(pantallas)) {
    expect(html.length, nombre).toBeGreaterThan(200)
    expect(html, nombre).not.toMatch(DE_COSTOS)
  }
  expect(pantallas.precio).toContain('$100.00')
  // Con el permiso sí aparecen: la prueba distingue.
  expect(precio(completos)).toMatch(DE_COSTOS)
  expect(dibujar(completos, Inicio, {})).toMatch(DE_COSTOS)
})

test('sin permiso de costos, el menú no ofrece Reglas y su dirección lo explica', () => {
  const visibles = SECCIONES.filter((s) => s.permisos.every((p) => sinCostos.permisos.includes(p)))
  expect(visibles.map((s) => s.nombre)).not.toContain('Reglas de precio')
  expect(visibles).toHaveLength(SECCIONES.length - 1)
  expect(dibujar(sinCostos, Reglas, {})).toContain('No se cuenta con permiso para ver los costos.')
})
