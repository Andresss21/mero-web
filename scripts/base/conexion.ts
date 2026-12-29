import { Client } from 'pg'

const LOCALES = ['localhost', '127.0.0.1']
export const esLocal = (url: string) => LOCALES.includes(new URL(url).hostname)

/** Fuera de esta computadora siempre cifra y comprueba el certificado, diga lo que diga la dirección. */
export async function conectar(url: string) {
  const limpia = new URL(url)
  for (const p of ['sslmode', 'channel_binding']) limpia.searchParams.delete(p)
  const cliente = new Client({
    connectionString: limpia.href,
    ssl: !esLocal(url),
    connectionTimeoutMillis: 15_000,
  })
  await cliente.connect()
  return cliente
}
