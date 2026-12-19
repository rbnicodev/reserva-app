/**
 * Tokens de la sesión, guardados en localStorage para sobrevivir a recargas y al cierre de la app.
 * El refresh token rota en cada renovación: siempre se guarda el último que devuelve el backend.
 */
export interface Tokens {
  accessToken: string
  refreshToken: string
}

const CLAVE_TOKENS = 'aljawas.tokens'
const CLAVE_DISPOSITIVO = 'aljawas.dispositivo'

type Oyente = (tokens: Tokens | null) => void
const oyentes = new Set<Oyente>()

export function leerTokens(): Tokens | null {
  try {
    const crudo = localStorage.getItem(CLAVE_TOKENS)
    return crudo ? (JSON.parse(crudo) as Tokens) : null
  } catch {
    return null
  }
}

export function guardarTokens(tokens: Tokens): void {
  localStorage.setItem(CLAVE_TOKENS, JSON.stringify(tokens))
  oyentes.forEach((o) => o(tokens))
}

export function borrarTokens(): void {
  localStorage.removeItem(CLAVE_TOKENS)
  oyentes.forEach((o) => o(null))
}

/** Avisa cuando la sesión empieza o termina (incluido el cierre forzado al caducar el refresh token). */
export function escucharTokens(oyente: Oyente): () => void {
  oyentes.add(oyente)
  return () => oyentes.delete(oyente)
}

/** Identificador estable de esta instalación: el backend liga a él las sesiones y el refresh token. */
export function dispositivoId(): string {
  let id = localStorage.getItem(CLAVE_DISPOSITIVO)
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem(CLAVE_DISPOSITIVO, id)
  }
  return id
}

/** true si el JWT caduca en menos de `margenSegundos` (o no se puede leer). */
export function caducaPronto(jwt: string, margenSegundos = 60): boolean {
  try {
    const carga = JSON.parse(atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    return typeof carga.exp !== 'number' || carga.exp * 1000 - Date.now() < margenSegundos * 1000
  } catch {
    return true
  }
}
