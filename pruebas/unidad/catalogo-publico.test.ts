import { existsSync, globSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { escenas, rutaDeEscena } from '@/componentes/publico/catalogo/escenas'
import { filtrar } from '@/componentes/publico/catalogo/filtrar'
import type { CatalogoPublico, ProductoPublico } from '@/compartido/tipos/catalogo'

const producto = (id: string, p: Partial<ProductoPublico>): ProductoPublico => ({
  id,
  nombre: id,
  descripcion: '',
  marcaId: null,
  categoriaId: 'monitores',
  precioCentavos: 10000,
  descuento: null,
  color: 'azul',
  anchoCaja: 20,
  fotos: [],
  puesto: null,
  ...p,
})
const FIN = '2027-01-01T00:00:00.000Z'
const antes = Date.parse(FIN) - 1
const catalogo: CatalogoPublico = {
  generadoEn: FIN,
  categorias: [
    { id: 'monitores', nombre: 'Monitores', nombreCorto: 'Monitores', frase: 'un monitor' },
    { id: 'perifericos', nombre: 'Periféricos', nombreCorto: 'Periféricos', frase: 'un periférico' },
  ],
  marcas: [{ id: 'm1', nombre: 'TP-Link' }],
  productos: [
    producto('a', { descuento: { centavos: 5000, fin: FIN } }),
    producto('b', { precioCentavos: 8000, categoriaId: 'perifericos' }),
    producto('c', { precioCentavos: 9000, marcaId: 'm1', descripcion: 'Conexión rápida' }),
  ],
}
const ids = (filtros: Partial<Parameters<typeof filtrar>[1]>, ahora = antes) =>
  filtrar(catalogo, { categoria: '', texto: '', orden: '', ...filtros }, ahora).map((p) => p.id)

test('sin filtros conserva el orden del catálogo', () => expect(ids({})).toEqual(['a', 'b', 'c']))
test('busca en nombre, descripción, categoría y marca', () => {
  expect(ids({ texto: 'conexion' })).toEqual(['c'])
  expect(ids({ texto: 'periferico' })).toEqual(['b'])
  expect(ids({ texto: 'tplink RAPIDA' })).toEqual(['c'])
  expect(ids({ texto: 'conexion', categoria: 'perifericos' })).toEqual([])
})
test('ordena con el precio de ese momento, sin alterar el catálogo', () => {
  expect(ids({ orden: 'menor' })).toEqual(['a', 'b', 'c'])
  expect(ids({ orden: 'menor' }, antes + 1)).toEqual(['b', 'c', 'a'])
  expect(ids({ orden: 'mayor' }, antes + 1)).toEqual(['a', 'c', 'b'])
  expect(catalogo.productos.map((p) => p.id)).toEqual(['a', 'b', 'c'])
})

test('cada categoría de la base tiene su escena, y cada escena sus archivos', () => {
  // Las categorías solo se crean con migraciones.
  const sql = globSync('drizzle/*.sql').map((f) => readFileSync(f, 'utf8'))
  const categorias = sql.flatMap((s) =>
    [...s.matchAll(/INSERT INTO categorias [^;]+;/gi)].flatMap(([insercion]) =>
      [...insercion.matchAll(/^\s*\('([a-z0-9_]+)'/gm)].map((m) => m[1]!),
    ),
  )
  expect(categorias.length).toBeGreaterThanOrEqual(8)
  expect(Object.keys(escenas).sort()).toEqual(categorias.sort())
  for (const { base, piezas, final, miniatura } of Object.values(escenas))
    for (const archivo of [base, ...piezas.map((p) => p.archivo), ...(final ? [final] : []), miniatura])
      expect(existsSync(`public${rutaDeEscena(archivo)}`), archivo).toBe(true)
})
