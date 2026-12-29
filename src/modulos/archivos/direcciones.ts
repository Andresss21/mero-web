import 'server-only'
import type { FotoPublica } from '@/compartido/tipos/catalogo'
import type { fotos } from './esquema'

type Fila = Pick<
  typeof fotos.$inferSelect,
  'almacen' | 'rutaGrande' | 'rutaChica' | 'ancho' | 'alto' | 'credito' | 'creditoUrl'
>

// La entrega 7 agrega la dirección del almacén de Vercel.
const ALMACEN: Record<Fila['almacen'], string> = { ejemplo: '/ejemplo', blob: '' }

export const fotoPublica = (f: Fila): FotoPublica => ({
  grande: `${ALMACEN[f.almacen]}/${f.rutaGrande}`,
  chica: `${ALMACEN[f.almacen]}/${f.rutaChica}`,
  ancho: f.ancho,
  alto: f.alto,
  credito: f.credito === null ? null : { texto: f.credito, url: f.creditoUrl },
})
