import { useEffect, useState } from 'react'

/** Un estado que se apaga solo. Activarlo otra vez antes de que termine no lo alarga. */
export function useUnRato(ms: number) {
  const [activo, setActivo] = useState(false)
  useEffect(() => {
    if (!activo) return
    const fin = setTimeout(() => setActivo(false), ms)
    return () => clearTimeout(fin)
  }, [activo, ms])
  return [activo, () => setActivo(true)] as const
}
