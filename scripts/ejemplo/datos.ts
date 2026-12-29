import type { Color } from '../../src/compartido/tipos/valores'
import type { Regla } from '../../src/compartido/tipos/panel'

// Todo es inventado, salvo los nombres de las piezas y los créditos de las fotos.

/** Fijo: repetir la carga encuentra lo que ya está. */
export const id = (grupo: number, n: number) =>
  `e0000000-0000-4000-8${String(grupo).padStart(3, '0')}-${String(n).padStart(12, '0')}`

export const MARCAS = [
  'Acer',
  'AMD',
  'Asus',
  'be quiet!',
  'Corsair',
  'Intel',
  'Kolink',
  'Logitech',
  'MSI',
  'Nexxt',
  'PNY',
  'Samsung',
  'TP-Link',
]

const porcentaje = { tipo: 'porcentaje', valorPorProducto: false, incluyeEnvio: true, version: 0 } as const
export const REGLAS = {
  estandar: { ...porcentaje, id: id(2, 1), nombre: 'Estándar', valor: 3000, terminacion: '95' },
  fijo: {
    id: id(2, 2),
    nombre: 'Aumento fijo',
    tipo: 'monto',
    valor: 1500,
    valorPorProducto: true,
    incluyeEnvio: true,
    terminacion: 'exacta',
    version: 0,
  },
  graficas: { ...porcentaje, id: id(2, 3), nombre: 'Gráficas', valor: 1500, terminacion: '99' },
} satisfies Record<string, Regla>

const LICENCIAS = {
  CC0: 'https://creativecommons.org/publicdomain/zero/1.0/',
  'CC BY 2.0': 'https://creativecommons.org/licenses/by/2.0/',
  'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/',
  'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/',
}

type Ejemplo = {
  /** Nombre de sus archivos en `public/ejemplo/`. */
  foto: string
  medidas: [ancho: number, alto: number]
  /** Autor y licencia en Wikimedia Commons. */
  credito?: [autor: string, licencia: keyof typeof LICENCIAS]
  marca: string
  nombre: string
  categoria: string
  descripcion: string
  /** En centavos. */
  costo: number
  envio: number
  /** Sin regla, `precio` es directo. */
  regla?: keyof typeof REGLAS
  propio?: number
  precio?: number
  descuento?: number
  ancho: number
  color?: Color
  puesto?: number
  fuera?: true
}

/** En el orden de cada categoría. */
export const PRODUCTOS: Ejemplo[] = [
  {
    foto: 'ed320',
    medidas: [1134, 1050],
    marca: 'Acer',
    nombre: 'Acer ED320QR',
    categoria: 'monitores',
    descripcion: 'Monitor curvo de 31.5", 1080p a 165 Hz. HDMI y DisplayPort.',
    costo: 20500,
    envio: 1000,
    regla: 'estandar',
    ancho: 40,
    puesto: 1,
  },
  {
    foto: 'mp251',
    medidas: [1200, 942],
    marca: 'MSI',
    nombre: 'MSI Pro MP251',
    categoria: 'monitores',
    descripcion: 'Monitor IPS de 24.5", 1080p a 100 Hz, con bocinas integradas.',
    costo: 8950,
    envio: 600,
    regla: 'estandar',
    descuento: 1500,
    ancho: 36,
    color: 'rosa',
    puesto: 2,
  },
  {
    foto: 'bolt',
    medidas: [1062, 951],
    marca: 'Nexxt',
    nombre: 'Nexxt Bolt AX1800',
    categoria: 'redes',
    descripcion: 'Dos nodos WiFi 6 en malla para cubrir toda la casa. Hasta 1800 Mbps.',
    costo: 4600,
    envio: 400,
    regla: 'fijo',
    propio: 1499,
    ancho: 28,
    color: 'azul_claro',
    puesto: 3,
  },
  {
    foto: 'h610',
    medidas: [709, 810],
    marca: 'MSI',
    nombre: 'MSI Pro H610M-G',
    categoria: 'placas',
    descripcion: 'Placa micro ATX para Intel Core 12, 13 y 14. Zócalo LGA1700.',
    costo: 7800,
    envio: 500,
    regla: 'fijo',
    propio: 1699,
    ancho: 25,
    color: 'blanco',
    puesto: 4,
  },
  {
    foto: 'a520',
    medidas: [597, 769],
    marca: 'Asus',
    nombre: 'Asus Prime A520M-K',
    categoria: 'placas',
    descripcion: 'Placa micro ATX para Ryzen 3000, 4000G y 5000. Zócalo AM4.',
    costo: 6600,
    envio: 500,
    precio: 8489,
    ancho: 25,
    color: 'rosa',
    puesto: 5,
  },
  {
    foto: 'ryzen',
    medidas: [900, 684],
    credito: ['Fritzchens Fritz', 'CC0'],
    marca: 'AMD',
    nombre: 'AMD Ryzen 5 2600',
    categoria: 'procesadores',
    descripcion: '6 núcleos y 12 hilos. Zócalo AM4.',
    costo: 5800,
    envio: 300,
    regla: 'estandar',
    ancho: 17,
  },
  {
    foto: 'i5',
    medidas: [748, 900],
    credito: ['Fritzchens Fritz', 'CC0'],
    marca: 'Intel',
    nombre: 'Intel Core i5-12400F',
    categoria: 'procesadores',
    descripcion: '6 núcleos y 12 hilos. LGA1700, necesita tarjeta gráfica.',
    costo: 9600,
    envio: 350,
    regla: 'estandar',
    ancho: 13,
  },
  {
    foto: 'rtx5060',
    medidas: [900, 588],
    credito: ['FreeMediaKid!', 'CC BY-SA 4.0'],
    marca: 'PNY',
    nombre: 'PNY RTX 5060 Ti 16 GB',
    categoria: 'graficas',
    descripcion: 'Doble ventilador, 16 GB GDDR7.',
    costo: 38750,
    envio: 1200,
    regla: 'graficas',
    ancho: 38,
  },
  {
    foto: 'rtx3070',
    medidas: [900, 385],
    credito: ['TheStriker', 'CC BY 4.0'],
    marca: 'MSI',
    nombre: 'MSI RTX 3070 Ventus 3X',
    categoria: 'graficas',
    descripcion: 'Triple ventilador, 8 GB GDDR6.',
    costo: 29400,
    envio: 1000,
    regla: 'graficas',
    ancho: 42,
    fuera: true,
  },
  {
    foto: 'vengeance',
    medidas: [900, 594],
    credito: ['Jacek Halicki', 'CC BY-SA 4.0'],
    marca: 'Corsair',
    nombre: 'Corsair Vengeance RGB 32 GB',
    categoria: 'memoria',
    descripcion: 'Dos módulos de 16 GB, DDR5 a 6000.',
    costo: 15000,
    envio: 400,
    regla: 'fijo',
    propio: 3599,
    ancho: 26,
  },
  {
    foto: 'ssd980',
    medidas: [900, 249],
    credito: ['D-Kuru', 'CC BY-SA 4.0'],
    marca: 'Samsung',
    nombre: 'Samsung 980 PRO 1 TB',
    categoria: 'memoria',
    descripcion: 'SSD M.2 NVMe, PCIe 4.0.',
    costo: 8900,
    envio: 300,
    regla: 'estandar',
    ancho: 24,
  },
  {
    foto: 'g502x',
    medidas: [439, 361],
    credito: ['Stan Lee', 'CC BY-SA 4.0'],
    marca: 'Logitech',
    nombre: 'Logitech G502 X Plus',
    categoria: 'perifericos',
    descripcion: 'Mouse inalámbrico con luces RGB.',
    costo: 10350,
    envio: 400,
    regla: 'estandar',
    descuento: 2000,
    ancho: 17,
  },
  {
    foto: 'g305',
    medidas: [313, 246],
    credito: ['Stan Lee', 'CC BY-SA 4.0'],
    marca: 'Logitech',
    nombre: 'Logitech G305',
    categoria: 'perifericos',
    descripcion: 'Mouse inalámbrico y liviano.',
    costo: 3100,
    envio: 300,
    regla: 'estandar',
    ancho: 16,
  },
  {
    foto: 'g910',
    medidas: [671, 290],
    credito: ['Sinchen.Lin', 'CC BY 2.0'],
    marca: 'Logitech',
    nombre: 'Logitech G910',
    categoria: 'perifericos',
    descripcion: 'Teclado mecánico completo, con luces RGB.',
    costo: 7050,
    envio: 600,
    regla: 'estandar',
    ancho: 44,
  },
  {
    foto: 'archer',
    medidas: [900, 681],
    credito: ['TaurusEmerald', 'CC BY-SA 4.0'],
    marca: 'TP-Link',
    nombre: 'TP-Link Archer BE9700',
    categoria: 'redes',
    descripcion: 'Router WiFi 7 de triple banda.',
    costo: 18400,
    envio: 800,
    regla: 'estandar',
    ancho: 34,
  },
  {
    foto: 'fuente',
    medidas: [900, 741],
    credito: ['PantheraLeo1359531', 'CC BY 4.0'],
    marca: 'be quiet!',
    nombre: 'be quiet! Straight Power 12',
    categoria: 'gabinetes',
    descripcion: 'Fuente modular de 1200 W, 80 Plus Platinum.',
    costo: 15700,
    envio: 1200,
    regla: 'estandar',
    ancho: 25,
    fuera: true,
  },
  {
    foto: 'kolink',
    medidas: [302, 642],
    credito: ['PantheraLeo1359531', 'CC BY 4.0'],
    marca: 'Kolink',
    nombre: 'Kolink Observatory RGB',
    categoria: 'gabinetes',
    descripcion: 'Gabinete ATX con vidrio templado y ventiladores RGB.',
    costo: 4500,
    envio: 1500,
    regla: 'fijo',
    propio: 1499,
    ancho: 20,
    fuera: true,
  },
]

export const FOTOS = PRODUCTOS.map((p, i) => ({
  id: id(3, i + 1),
  almacen: 'ejemplo' as const,
  rutaGrande: `${p.foto}-1200.webp`,
  rutaChica: `${p.foto}-640.webp`,
  ancho: p.medidas[0],
  alto: p.medidas[1],
  credito: p.credito ? `Foto de ${p.credito[0]}, recortada. ${p.credito[1]}` : null,
  creditoUrl: p.credito ? LICENCIAS[p.credito[1]] : null,
}))

/** Mensajes por semana, de la más vieja a la actual. */
export const SEMANAS = [9, 11, 13, 15]

/** Lo que llevaba cada caja, por foto. */
export const CAJAS = [
  ...Array<string[]>(6).fill(['ed320']),
  ['ed320', 'vengeance'],
  ['ed320', 'g305'],
  ...Array<string[]>(4).fill(['mp251']),
  ['mp251', 'g502x'],
  ['mp251', 'g502x'],
  ...Array<string[]>(3).fill(['rtx5060']),
  ['rtx5060', 'i5'],
  ['rtx5060', 'vengeance'],
  ...Array<string[]>(3).fill(['bolt']),
  ['bolt', 'a520'],
]
export const PRESUPUESTOS: [busca: string, uso: string, dolares: number][] = [
  ...Array<[string, string, number]>(4).fill(['una PC completa', 'jugar', 700]),
  ['una PC completa', 'jugar', 1200],
  ['una PC completa', 'trabajar', 700],
  ['mejorar mi PC', 'jugar', 300],
  ['mejorar mi PC', 'diseñar y editar', 450],
  ['una laptop', 'estudiar', 500],
  ['una laptop', 'estudiar', 600],
  ['un monitor', 'programar', 250],
]
export const OTROS_MODELOS = [
  ...['graficas', 'graficas', 'graficas', 'graficas', 'procesadores', 'gabinetes'].map((categoriaId) => ({
    categoriaId,
  })),
  ...['rtx 4060', 'laptop', 'silla gamer'].map((termino) => ({ termino })),
]
export const CONTACTOS = 5

export const CAJAS_INICIADAS = 41
export const NO_ENCONTRADOS: [termino: string, veces: number][] = [
  ['rtx 4060', 6],
  ['laptop', 4],
  ['silla gamer', 3],
  ['ddr4 16gb', 2],
  ['ps5', 1],
]
