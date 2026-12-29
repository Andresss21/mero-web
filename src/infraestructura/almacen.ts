import 'server-only'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { del, put } from '@vercel/blob'
import { variables } from './variables'

const { VERCEL_ENV, BLOB_STORE_ID, BLOB_READ_WRITE_TOKEN } = variables

/** Primera parte de cada ruta. Cada ambiente guarda y borra solo lo suyo. */
export const AMBIENTE = VERCEL_ENV === 'production' ? 'prod' : VERCEL_ENV === 'preview' ? 'prueba' : 'local'

// La clave tiene la forma `vercel_blob_rw_{almacén}_{secreto}`.
const almacen = BLOB_STORE_ID?.replace(/^store_/, '') ?? BLOB_READ_WRITE_TOKEN?.split('_')[3]

/** Sin Vercel, los archivos van a `public/local/`, que git ignora y `pnpm dev` sirve. */
const enDisco = (ruta: string) => join(process.cwd(), 'public', ruta)

export async function guardarArchivo(ruta: string, contenido: Buffer) {
  if (AMBIENTE === 'local') {
    await mkdir(dirname(enDisco(ruta)), { recursive: true })
    return writeFile(enDisco(ruta), contenido, { flag: 'wx' })
  }
  // Sin sufijo ni permiso para reemplazar: la ruta ya es única y nunca cambia de contenido.
  await put(ruta, contenido, {
    access: 'public',
    contentType: 'image/webp',
    addRandomSuffix: false,
    cacheControlMaxAge: 365 * 24 * 60 * 60,
  })
}

export async function borrarArchivos(rutas: string[]) {
  if (AMBIENTE === 'local') await Promise.all(rutas.map((ruta) => rm(enDisco(ruta), { force: true })))
  else await del(rutas)
}

export const direccionDe = (ruta: string) =>
  ruta.startsWith('local/')
    ? `/${ruta}`
    : `https://${almacen?.toLowerCase()}.public.blob.vercel-storage.com/${ruta}`
