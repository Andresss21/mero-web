'use client'
import { useRef } from 'react'
import { aparecer } from '../movimiento/aparecer'
import { useAnimacion } from '../movimiento/use-animacion'

/** Un `h2` que aparece al llegar a él. */
export function Titulo({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null)
  useAnimacion(ref, ({ quieto }) => {
    if (!quieto) aparecer(ref.current!)
  })
  return <h2 ref={ref}>{children}</h2>
}
