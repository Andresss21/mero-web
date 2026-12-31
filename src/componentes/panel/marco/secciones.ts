import type { Permiso } from '@/compartido/tipos/permisos'
import type { NombreDeIcono } from '../basicos/icono'

/** Una línea por pantalla. De aquí salen el menú, la hoja de celular y, con `enBarra`, la barra inferior. */
export const SECCIONES: {
  ruta: string
  nombre: string
  icono: NombreDeIcono
  permiso: Permiso
  enBarra?: true
  /** En la barra inferior, donde no cabe el nombre completo. */
  corto?: string
  /** Abajo en el menú, junto a «Cerrar sesión». */
  alFinal?: true
}[] = [
  { ruta: '/panel', nombre: 'Inicio', icono: 'inicio', permiso: 'panel:leer', enBarra: true },
  {
    ruta: '/panel/pagina',
    nombre: 'Editar la página',
    corto: 'Página',
    icono: 'pagina',
    permiso: 'catalogo:escribir',
    enBarra: true,
  },
  { ruta: '/panel/rotar', nombre: 'Rotar el catálogo', icono: 'rotar', permiso: 'catalogo:escribir' },
  { ruta: '/panel/descuentos', nombre: 'Descuentos', icono: 'descuento', permiso: 'precios:escribir' },
  { ruta: '/panel/reglas', nombre: 'Reglas de precio', icono: 'regla', permiso: 'precios:escribir' },
  {
    ruta: '/panel/metricas',
    nombre: 'Métricas',
    icono: 'metricas',
    permiso: 'metricas:leer',
    enBarra: true,
  },
  { ruta: '/panel/ajustes', nombre: 'Ajustes', icono: 'ajustes', permiso: 'ajustes:escribir', alFinal: true },
]

/** Inicio es la raíz de las demás rutas: solo se marca en la suya. */
export const estaEn = (ruta: string, actual: string) =>
  actual === ruta || (ruta !== '/panel' && actual.startsWith(`${ruta}/`))
