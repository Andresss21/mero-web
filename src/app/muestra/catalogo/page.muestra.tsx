import { Adelanto } from '@/componentes/publico/adelanto/adelanto'
import { Catalogo } from '@/componentes/publico/catalogo/catalogo'
import { TiraDestacados } from '@/componentes/publico/destacados/tira'
import { Marco } from '@/componentes/publico/marco/marco'
import { Pedido } from '@/componentes/publico/pedido/pedido'
import type { CatalogoPublico, ProductoPublico } from '@/compartido/tipos/catalogo'

// Solo existe con `pnpm dev`. Los productos con los que se midió el diseño, para que las pruebas no
// dependan de lo que se cambie en el panel. Cubre estantes con 0, 1, 2 y 3 productos.
const CATEGORIAS: [id: string, nombre: string, corto: string, frase: string][] = [
  ['procesadores', 'Procesadores', 'Procesadores', 'un procesador'],
  ['graficas', 'Tarjetas gráficas', 'Gráficas', 'una tarjeta gráfica'],
  ['placas', 'Placas madre', 'Placas', 'una placa madre'],
  ['memoria', 'Memoria y discos', 'Memoria', 'memoria o un disco'],
  ['monitores', 'Monitores', 'Monitores', 'un monitor'],
  ['perifericos', 'Periféricos', 'Periféricos', 'un periférico'],
  ['gabinetes', 'Gabinetes y fuentes', 'Gabinetes', 'un gabinete o una fuente'],
  ['redes', 'Redes y WiFi', 'Redes', 'algo para la red'],
]
const PRODUCTOS: [foto: string, categoria: string, nombre: string, centavos: number, descripcion: string][] =
  [
    ['ryzen', 'procesadores', 'AMD Ryzen 5 2600', 7999, '6 núcleos y 12 hilos. Zócalo AM4.'],
    [
      'i5',
      'procesadores',
      'Intel Core i5-12400F',
      12999,
      '6 núcleos y 12 hilos. LGA1700, necesita tarjeta gráfica.',
    ],
    ['rtx5060', 'graficas', 'PNY RTX 5060 Ti 16 GB', 45999, 'Doble ventilador, 16 GB GDDR7.'],
    [
      'h610',
      'placas',
      'MSI Pro H610M-G',
      9999,
      'Placa micro ATX para Intel Core 12, 13 y 14. Zócalo LGA1700.',
    ],
    [
      'a520',
      'placas',
      'Asus Prime A520M-K',
      8489,
      'Placa micro ATX para Ryzen 3000, 4000G y 5000. Zócalo AM4.',
    ],
    ['vengeance', 'memoria', 'Corsair Vengeance RGB 32 GB', 18999, 'Dos módulos de 16 GB, DDR5 a 6000.'],
    ['ssd980', 'memoria', 'Samsung 980 PRO 1 TB', 11999, 'SSD M.2 NVMe, PCIe 4.0.'],
    [
      'ed320',
      'monitores',
      'Acer ED320QR',
      27995,
      'Monitor curvo de 31.5", 1080p a 165 Hz. HDMI y DisplayPort.',
    ],
    [
      'mp251',
      'monitores',
      'MSI Pro MP251',
      12495,
      'Monitor IPS de 24.5", 1080p a 100 Hz, con bocinas integradas.',
    ],
    ['g910', 'perifericos', 'Logitech G910', 9999, 'Teclado mecánico completo, con luces RGB.'],
    ['g502x', 'perifericos', 'Logitech G502 X Plus', 13999, 'Mouse inalámbrico con luces RGB.'],
    ['g305', 'perifericos', 'Logitech G305', 4499, 'Mouse inalámbrico y liviano.'],
    [
      'bolt',
      'redes',
      'Nexxt Bolt AX1800',
      6499,
      'Dos nodos WiFi 6 en malla para cubrir toda la casa. Hasta 1800 Mbps.',
    ],
    ['archer', 'redes', 'TP-Link Archer BE9700', 24999, 'Router WiFi 7 de triple banda.'],
  ]
const DESCUENTOS: Record<string, number> = { mp251: 1500, g502x: 2000 }

const productos = PRODUCTOS.map(
  ([foto, categoriaId, nombre, precioCentavos, descripcion]): ProductoPublico => ({
    id: foto,
    nombre,
    descripcion,
    marcaId: null,
    categoriaId,
    precioCentavos,
    descuento: DESCUENTOS[foto] ? { centavos: DESCUENTOS[foto], fin: null } : null,
    color: 'azul',
    anchoCaja: 25,
    fotos: [
      {
        grande: `/ejemplo/${foto}-1200.webp`,
        chica: `/ejemplo/${foto}-640.webp`,
        ancho: 640,
        alto: 640,
        credito: null,
      },
    ],
    puesto: null,
  }),
)

type Caso = 'vacio' | 'sin-escena' | 'sin-destacados' | 'un-destacado' | 'pedido'
type Props = { searchParams: Promise<{ caso?: Caso }> }

/** Lo que se muestra en cada caso. En los demás, el catálogo. */
const CONTENIDO: { [caso in Caso]?: React.ReactNode } = {
  'sin-destacados': <TiraDestacados />,
  'un-destacado': <TiraDestacados />,
  pedido: (
    <>
      <Pedido />
      <Adelanto />
    </>
  ),
}

export default async function Muestra({ searchParams }: Props) {
  const { caso } = await searchParams
  const categorias = CATEGORIAS.map(([id, nombre, nombreCorto, frase]) => ({
    id,
    nombre,
    nombreCorto,
    frase,
  }))
  const catalogo: CatalogoPublico = {
    generadoEn: '2026-12-31T18:00:00.000Z',
    categorias:
      caso === 'sin-escena'
        ? [{ id: 'sillas', nombre: 'Sillas', nombreCorto: 'Sillas', frase: 'una silla' }]
        : categorias,
    marcas: [],
    productos:
      caso === 'vacio'
        ? []
        : caso === 'sin-escena'
          ? productos.slice(0, 1).map((p) => ({ ...p, categoriaId: 'sillas' }))
          : caso === 'un-destacado'
            ? productos.slice(0, 1).map((p) => ({ ...p, puesto: 1 as const }))
            : productos,
  }
  return <Marco catalogo={catalogo}>{(caso && CONTENIDO[caso]) ?? <Catalogo />}</Marco>
}
