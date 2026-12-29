import 'server-only'
import { randomBytes } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { base } from '@/infraestructura/base'
import { direccionDelSitio } from '@/infraestructura/variables'
import { auth } from './auth'
import { session, twoFactor, user, verification } from './esquema'
import { anotarEvento } from './eventos'

// Las usan los comandos de scripts/usuario.ts. Ninguna entrada web las llama.

const VIGENCIA = 48 * 60 * 60 * 1000

async function personaCon(correo: string) {
  const [persona] = await base.select().from(user).where(eq(user.email, correo.toLowerCase()))
  if (!persona) throw new Error('No hay una persona con ese correo.')
  return persona
}

/** Crea a la persona si no existe y devuelve un enlace de un solo uso para escribir su clave. */
export async function invitar(correo: string, nombre: string) {
  const { internalAdapter } = await auth.$context
  const existente = await internalAdapter.findUserByEmail(correo)
  // Sin clave: hasta que use el enlace, nadie puede entrar con ese correo.
  const persona =
    existente?.user ??
    (await internalAdapter.createUser(
      { email: correo, name: nombre, emailVerified: true, role: 'gestion' },
      { method: 'admin' },
    ))
  // Una invitación nueva anula las anteriores.
  await base.delete(verification).where(eq(verification.value, persona!.id))
  const token = randomBytes(32).toString('base64url')
  await internalAdapter.createVerificationValue({
    identifier: `reset-password:${token}`,
    value: persona!.id,
    expiresAt: new Date(Date.now() + VIGENCIA),
  })
  await anotarEvento('invitacion', { usuarioId: persona!.id })
  // Lo que sigue a # no viaja al servidor ni queda en sus registros.
  return `${direccionDelSitio}/panel/clave#${token}`
}

/** La base borra también sus sesiones, su clave y su segundo factor. */
export async function quitar(correo: string) {
  const { id } = await personaCon(correo)
  await base.transaction(async (tx) => {
    await tx.delete(verification).where(eq(verification.value, id))
    await tx.delete(user).where(eq(user.id, id))
  })
  await anotarEvento('persona_quitada')
}

/** Para quien perdió el celular y sus códigos de respaldo. */
export async function reiniciarFactor(correo: string) {
  const { id } = await personaCon(correo)
  await base.transaction(async (tx) => {
    await tx.delete(twoFactor).where(eq(twoFactor.userId, id))
    await tx.update(user).set({ twoFactorEnabled: false, updatedAt: new Date() }).where(eq(user.id, id))
    await tx.delete(session).where(eq(session.userId, id))
    await tx.delete(verification).where(eq(verification.value, id))
  })
  await anotarEvento('factor_reiniciado', { usuarioId: id })
}
