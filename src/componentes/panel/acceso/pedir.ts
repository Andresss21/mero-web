type Respuesta = {
  code?: string
  twoFactorRedirect?: boolean
  totpURI?: string
  backupCodes?: string[]
}

const MENSAJES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: 'El correo o la contraseña no coinciden.',
  INVALID_EMAIL: 'El correo o la contraseña no coinciden.',
  INVALID_PASSWORD: 'La contraseña no coincide.',
  INVALID_TOKEN: 'El enlace ya se usó o venció. Hace falta pedir otro.',
  PASSWORD_COMPROMISED: 'Esa contraseña aparece en filtraciones conocidas. Hace falta otra.',
  INVALID_CODE: 'El código no coincide.',
  INVALID_BACKUP_CODE: 'El código no coincide.',
  INVALID_TWO_FACTOR_COOKIE: 'Pasó mucho tiempo. Hace falta iniciar sesión de nuevo.',
  TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE: 'Demasiados intentos. Hace falta iniciar sesión de nuevo.',
  ACCOUNT_TEMPORARILY_LOCKED: 'Demasiados intentos. Se puede volver a probar en 15 minutos.',
  TOTP_ALREADY_ENABLED: 'El segundo factor ya está configurado.',
}

/** Llama a una ruta de acceso. Si no sale bien, `mensaje` dice por qué. */
export async function pedir(ruta: string, cuerpo: object = {}) {
  try {
    const r = await fetch(`/api/auth${ruta}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cuerpo),
    })
    const datos = (await r.json()) as Respuesta
    if (r.ok) return { datos }
    if (r.status === 429 && !datos.code)
      return { mensaje: 'Demasiados intentos. Se puede volver a probar en un minuto.' }
    return { mensaje: MENSAJES[datos.code ?? ''] ?? 'No se pudo completar. Se puede intentar de nuevo.' }
  } catch {
    return { mensaje: 'No hay conexión. Se puede intentar de nuevo.' }
  }
}

/** Con carga completa: descarta las pantallas que Next.js guarda en memoria de la sesión anterior. */
export const cambiarDeSesion = (ruta: '/panel' | '/panel/entrar') => location.assign(ruta)
