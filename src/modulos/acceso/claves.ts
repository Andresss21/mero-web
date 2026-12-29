import 'server-only'
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto'

type Costo = { ln: number; r: number; p: number }
/** Mínimo de OWASP. Al subirlo, las claves viejas se siguen comprobando con el suyo. */
const VIGENTE: Costo = { ln: 17, r: 8, p: 1 }
const LARGO = 64

const derivar = (clave: string, sal: Buffer, { ln, r, p }: Costo) =>
  new Promise<Buffer>((listo, falla) =>
    scrypt(
      // La misma letra con tilde puede llegar escrita de dos formas según el teclado.
      clave.normalize('NFKC'),
      sal,
      LARGO,
      { N: 2 ** ln, r, p, maxmem: 256 * 2 ** ln * r },
      (error, hash) => (error ? falla(error) : listo(hash)),
    ),
  )

/** `scrypt$ln=17,r=8,p=1$sal$hash` */
export async function cifrarClave(clave: string) {
  const sal = randomBytes(16)
  const hash = await derivar(clave, sal, VIGENTE)
  const { ln, r, p } = VIGENTE
  return `scrypt$ln=${ln},r=${r},p=${p}$${sal.toString('base64')}$${hash.toString('base64')}`
}

export async function comprobarClave({ hash, password }: { hash: string; password: string }) {
  const m = /^scrypt\$ln=(\d{1,2}),r=(\d{1,2}),p=(\d{1,2})\$([\w+/=]+)\$([\w+/=]+)$/.exec(hash)
  if (!m) return false
  const esperado = Buffer.from(m[5]!, 'base64')
  const obtenido = await derivar(password, Buffer.from(m[4]!, 'base64'), {
    ln: Number(m[1]),
    r: Number(m[2]),
    p: Number(m[3]),
  })
  return esperado.length === LARGO && timingSafeEqual(esperado, obtenido)
}
