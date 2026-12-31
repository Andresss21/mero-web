import { useEffect } from 'react'
import { normalizar } from '@/compartido/funciones/texto'
import { nuevoId, registrar } from '../mensajes/registrar'

const ESPERA = 1500
const enviados = new Set<string>()

/** Cuenta lo que se busca y no hay: al dejar de escribir, y una vez por término en cada visita. */
export function useBusquedaSinResultado(buscado: string, hayResultados: boolean) {
  const termino = normalizar(buscado).slice(0, 200)
  useEffect(() => {
    if (hayResultados || termino.length < 3 || enviados.has(termino)) return
    const espera = setTimeout(() => {
      enviados.add(termino)
      registrar({ tipo: 'busqueda_sin_resultado', id: nuevoId(), termino })
    }, ESPERA)
    return () => clearTimeout(espera)
  }, [termino, hayResultados])
}
