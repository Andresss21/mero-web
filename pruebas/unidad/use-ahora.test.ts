import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { useAhora } from '@/compartido/funciones/use-ahora'

// Sin navegador: se reemplaza useSyncExternalStore para probar la suscripción directamente.
type Tienda = { suscribir: (avisar: () => void) => () => void; leer: () => number }
const tienda = vi.hoisted(() => ({ actual: undefined as Tienda | undefined }))
vi.mock('react', async (original) => {
  const react = await original<typeof import('react')>()
  return {
    ...react,
    useSyncExternalStore: (suscribir: Tienda['suscribir'], leer: Tienda['leer'], servidor: () => number) => {
      tienda.actual = { suscribir, leer }
      return servidor()
    },
  }
})

const inicio = '2027-01-01T00:00:00.000Z'
const DIA = 86_400_000
const en = (ms: number) => new Date(Date.parse(inicio) + ms).toISOString()
const oyentes = new Set<() => void>()

beforeEach(() => {
  vi.useFakeTimers({ now: Date.parse(inicio) })
  vi.stubGlobal('document', {
    addEventListener: (_: string, f: () => void) => oyentes.add(f),
    removeEventListener: (_: string, f: () => void) => oyentes.delete(f),
  })
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function montar(vencimientos: (string | null)[]) {
  const Hora = () => String(useAhora(inicio, vencimientos))
  const html = renderToString(createElement(Hora))
  const avisar = vi.fn()
  const { suscribir, leer } = tienda.actual!
  return { html, avisar, leer, soltar: suscribir(avisar) }
}

test('el primer dibujo usa la hora del servidor', () => {
  const { html, soltar } = montar([])
  soltar()
  expect(html).toBe(String(Date.parse(inicio)))
})

test('cambia al vencer cada descuento y no entre ellos', () => {
  const { avisar, leer, soltar } = montar([en(2000), null, en(1000)])
  vi.advanceTimersByTime(999)
  expect(avisar).not.toHaveBeenCalled()
  expect(leer()).toBe(Date.parse(inicio))
  vi.advanceTimersByTime(1)
  expect(leer()).toBe(Date.parse(en(1000)))
  vi.advanceTimersByTime(500)
  expect(leer()).toBe(Date.parse(en(1000)))
  vi.advanceTimersByTime(500)
  expect(leer()).toBe(Date.parse(en(2000)))
  expect(avisar).toHaveBeenCalledTimes(2)
  soltar()
  expect(vi.getTimerCount()).toBe(0)
  expect(oyentes.size).toBe(0)
})

test('un vencimiento a 40 días no se dispara de inmediato', () => {
  const { leer, soltar } = montar([en(40 * DIA)])
  vi.advanceTimersByTime(39 * DIA)
  expect(leer()).toBe(Date.parse(inicio))
  vi.advanceTimersByTime(DIA)
  expect(leer()).toBe(Date.parse(en(40 * DIA)))
  soltar()
})

test('al volver a la pestaña se revisa la hora', () => {
  const { avisar, leer, soltar } = montar([en(1000)])
  vi.setSystemTime(Date.parse(inicio) + 5000)
  oyentes.forEach((f) => f())
  expect(avisar).toHaveBeenCalledOnce()
  expect(leer()).toBe(Date.parse(en(1000)))
  soltar()
})
