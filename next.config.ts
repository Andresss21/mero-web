import type { NextConfig } from 'next'
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants'
import { encabezados } from './encabezados'

const config = (fase: string): NextConfig => ({
  // Las páginas `.muestra.tsx` solo existen con `pnpm dev`.
  pageExtensions: ['ts', 'tsx', ...(fase === PHASE_DEVELOPMENT_SERVER ? ['muestra.tsx'] : [])],
  // `next dev` escribiría un AGENTS.md; los documentos no van en el repositorio.
  agentRules: false,
  experimental: { agentUpgrade: false },
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  headers: async () => [{ source: '/(.*)', headers: encabezados(fase === PHASE_DEVELOPMENT_SERVER) }],
})

export default config
