/** Next.js escribe scripts en la página; permitirlos uno por uno impediría dejarla lista de antemano. */
const politica = (enDesarrollo: boolean) =>
  [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${enDesarrollo ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    // `data:` y `blob:` son para la foto que se está preparando en el dashboard.
    "img-src 'self' data: blob: https://*.public.blob.vercel-storage.com",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ')

const comunes = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  // La propuesta usa la marca de Mero sin que la haya aprobado: no debe aparecer en buscadores.
  { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
]

export const encabezados = (enDesarrollo: boolean) => [
  ...comunes,
  { key: 'Content-Security-Policy', value: politica(enDesarrollo) },
]
export const ENCABEZADOS = encabezados(false)
