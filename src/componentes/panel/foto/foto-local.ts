import type { FotoPublica } from '@/compartido/tipos/catalogo'
import type { Resultado } from '@/compartido/tipos/resultado'
import { limites, quitarFondo } from './quitar-fondo'

/** Una foto escogida que todavía no se sube. Se puede usar donde va una del servidor. */
export type FotoLocal = FotoPublica & {
  id: null
  estado: 'limpia' | 'quitada' | 'entera' | 'original'
  /** Si se quitó el fondo, la otra versión. */
  otra?: FotoLocal
}

/** Lo que admite el servidor. */
const PESO_MAXIMO = 4 * 1024 * 1024
const LADO = 1200

/**
 * Los archivos, por su dirección temporal: el borrador solo guarda textos. Viven hasta que se guarda el
 * producto o se cierra la pestaña.
 */
const archivos = new Map<string, { archivo: Blob; id?: string }>()

function lienzo(ancho: number, alto: number) {
  const elemento = Object.assign(document.createElement('canvas'), { width: ancho, height: alto })
  const pincel = elemento.getContext('2d', { willReadFrequently: true })!
  pincel.imageSmoothingQuality = 'high'
  return { elemento, pincel }
}

/** JPEG si no hay nada transparente: conserva una foto con fondo en poco peso. Safari entrega PNG en vez de WebP. */
const codificar = (elemento: HTMLCanvasElement, opaca: boolean) =>
  new Promise<Blob>((bien, mal) =>
    elemento.toBlob(
      (b) => (b ? bien(b) : mal(new Error('No se pudo codificar la foto.'))),
      opaca ? 'image/jpeg' : 'image/webp',
      0.9,
    ),
  )

async function guardar(
  elemento: HTMLCanvasElement,
  opaca: boolean,
  estado: FotoLocal['estado'],
): Promise<FotoLocal> {
  let actual = elemento
  let archivo = await codificar(actual, opaca)
  while (archivo.size > PESO_MAXIMO) {
    const menor = lienzo(Math.round(actual.width * 0.8), Math.round(actual.height * 0.8))
    menor.pincel.drawImage(actual, 0, 0, menor.elemento.width, menor.elemento.height)
    actual = menor.elemento
    archivo = await codificar(actual, opaca)
  }
  const direccion = URL.createObjectURL(archivo)
  archivos.set(direccion, { archivo })
  return {
    id: null,
    grande: direccion,
    chica: direccion,
    ancho: actual.width,
    alto: actual.height,
    credito: null,
    estado,
  }
}

/** Endereza, reduce y quita el fondo, todo en el navegador. `null` si el archivo no es una foto que se pueda abrir. */
export async function prepararFoto(escogido: Blob): Promise<FotoLocal | null> {
  const mapa = await createImageBitmap(escogido, { imageOrientation: 'from-image' }).catch(() => null)
  if (!mapa) return null
  const escala = Math.min(1, LADO / Math.max(mapa.width, mapa.height))
  const ancho = Math.max(1, Math.round(mapa.width * escala))
  const alto = Math.max(1, Math.round(mapa.height * escala))
  const { elemento, pincel } = lienzo(ancho, alto)
  pincel.drawImage(mapa, 0, 0, ancho, alto)
  mapa.close()

  const datos = pincel.getImageData(0, 0, ancho, alto)
  let opaca = true
  for (let i = 3; opaca && i < datos.data.length; i += 4) opaca = datos.data[i] === 255
  const estado = quitarFondo(datos.data, ancho, alto)
  if (estado === 'entera') return guardar(elemento, opaca, estado)

  const visible = limites(datos.data, ancho, alto)
  const recorte = lienzo(visible.ancho, visible.alto)
  recorte.pincel.putImageData(datos, -visible.x, -visible.y)
  const foto = await guardar(recorte.elemento, false, estado)
  return estado === 'limpia' ? foto : { ...foto, otra: await guardar(elemento, opaca, 'original') }
}

/** Cambia entre la foto sin fondo y la original. */
export const conLaOtra = ({ otra, ...foto }: FotoLocal): FotoLocal => (otra ? { ...otra, otra: foto } : foto)

/** Sube una vez: si después falla el producto, al reintentar usa la que ya subió. */
export async function subirFoto({ grande }: FotoLocal): Promise<Resultado<string>> {
  const local = archivos.get(grande)!
  if (local.id) return { ok: true, datos: local.id }
  const respuesta = await fetch('/api/panel/fotos', { method: 'POST', body: local.archivo })
  const r: Resultado<{ id: string }> = await respuesta.json()
  if (!r.ok) return r
  local.id = r.datos.id
  return { ok: true, datos: r.datos.id }
}

export function olvidarFotos() {
  for (const direccion of archivos.keys()) URL.revokeObjectURL(direccion)
  archivos.clear()
}
