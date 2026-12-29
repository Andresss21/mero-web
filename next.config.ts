import type { NextConfig } from 'next'
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants'

const encabezados = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  // La propuesta usa la marca de Mero sin que la haya aprobado: no debe aparecer en buscadores.
  { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
]

const config = (fase: string): NextConfig => ({
  // Las páginas `.muestra.tsx` solo existen con `pnpm dev`.
  pageExtensions: ['ts', 'tsx', ...(fase === PHASE_DEVELOPMENT_SERVER ? ['muestra.tsx'] : [])],
  // `next dev` escribiría un AGENTS.md; los documentos no van en el repositorio.
  agentRules: false,
  experimental: { agentUpgrade: false },
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  headers: async () => [{ source: '/(.*)', headers: encabezados }],
})

export default config
