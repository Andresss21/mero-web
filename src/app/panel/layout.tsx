import type { Metadata } from 'next'
import { Onest } from 'next/font/google'
import './panel.css'

const onest = Onest({ subsets: ['latin'], variable: '--fuente-onest' })

export const metadata: Metadata = {
  // Instala solo el panel: la página pública queda fuera de su `scope`.
  manifest: '/panel/manifiesto.webmanifest',
  appleWebApp: { title: 'Panel de Mero' },
  title: { default: 'Mero: administración', template: '%s · Mero' },
}

export default function MarcoDelPanel({ children }: { children: React.ReactNode }) {
  return <div className={`${onest.variable} panel`}>{children}</div>
}
