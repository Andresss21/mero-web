import 'server-only'
import type { FotoPublica } from '@/compartido/tipos/catalogo'
import { direccionDe } from '@/infraestructura/almacen'
import type { fotos } from './esquema'

type Fila = Pick<
  typeof fotos.$inferSelect,
  'almacen' | 'rutaGrande' | 'rutaChica' | 'ancho' | 'alto' | 'credito' | 'creditoUrl'
>

const direccion = (f: Fila, ruta: string) =>
  f.almacen === 'ejemplo' ? `/ejemplo/${ruta}` : direccionDe(ruta)

export const fotoPublica = (f: Fila): FotoPublica => ({
  grande: direccion(f, f.rutaGrande),
  chica: direccion(f, f.rutaChica),
  ancho: f.ancho,
  alto: f.alto,
  credito: f.credito === null ? null : { texto: f.credito, url: f.creditoUrl },
})
