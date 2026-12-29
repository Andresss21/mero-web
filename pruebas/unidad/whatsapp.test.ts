import { expect, test, vi } from 'vitest'

test('el enlace y el texto visible salen de la misma variable', async () => {
  vi.stubEnv('NEXT_PUBLIC_WHATSAPP', '50370000000')
  const { enlaceWhatsapp, telefonoVisible } = await import('@/compartido/funciones/whatsapp')
  expect(telefonoVisible()).toBe('7000-0000')
  expect(enlaceWhatsapp('¿Tenés la RTX & más?')).toBe(
    'https://wa.me/50370000000?text=%C2%BFTen%C3%A9s%20la%20RTX%20%26%20m%C3%A1s%3F',
  )
})
