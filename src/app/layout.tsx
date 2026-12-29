import type { Metadata } from 'next'
import { Anybody } from 'next/font/google'
import './globals.css'

const anybody = Anybody({ subsets: ['latin'], axes: ['wdth'], variable: '--fuente-anybody' })

export const metadata: Metadata = {
  title: 'Mero',
  robots: { index: false, follow: false },
}

export default function Documento({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-SV" className={anybody.variable}>
      <body>{children}</body>
    </html>
  )
}
