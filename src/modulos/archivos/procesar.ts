import 'server-only'
import sharp from 'sharp'
import { ErrorDeNegocio } from '@/infraestructura/errores'

// Solo tres formatos. Un SVG puede llevar código y los demás lectores no hacen falta.
sharp.block({ operation: ['VipsForeignLoad'] })
sharp.unblock({ operation: ['VipsForeignLoadJpeg', 'VipsForeignLoadPng', 'VipsForeignLoadWebp'] })

const MAXIMO_PIXELES = 40_000_000

/** Vuelve a codificar la imagen en dos tamaños. sharp descarta los metadatos, como la ubicación. */
export async function procesar(original: Buffer) {
  try {
    // Endereza primero: la orientación viene en los metadatos.
    const imagen = sharp(original, { limitInputPixels: MAXIMO_PIXELES, failOn: 'error' }).autoOrient()
    const enWebp = (lado: number) =>
      imagen
        .clone()
        .resize({ width: lado, height: lado, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 82 })
        .timeout({ seconds: 15 })
        .toBuffer({ resolveWithObject: true })
    const [grande, chica] = await Promise.all([enWebp(1200), enWebp(640)])
    return { grande: grande.data, chica: chica.data, ancho: grande.info.width, alto: grande.info.height }
  } catch {
    throw new ErrorDeNegocio('VALIDACION', 'No se pudo leer la imagen. Se admiten JPG, PNG y WebP.', {
      foto: 'No se pudo leer la imagen.',
    })
  }
}
