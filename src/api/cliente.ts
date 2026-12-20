import createClient from 'openapi-fetch'
import type { components, paths } from './esquema'
import { borrarTokens, caducaPronto, dispositivoId, guardarTokens, leerTokens } from '../auth/sesion'

export type Esquemas = components['schemas']

const BASE = import.meta.env.VITE_API_URL ?? ''

/** Error de la API con el código estable del backend (ver docs/API.md del backend). */
export class ErrorApi extends Error {
  readonly estado: number
  readonly codigo: string

  constructor(estado: number, codigo: string, mensaje: string) {
    super(mensaje)
    this.estado = estado
    this.codigo = codigo
  }
}

let renovacionEnCurso: Promise<boolean> | null = null

/** Renueva el access token. Varias peticiones a la vez comparten una sola renovación. */
function renovarUnaVez(): Promise<boolean> {
  renovacionEnCurso ??= renovar().finally(() => {
    renovacionEnCurso = null
  })
  return renovacionEnCurso
}

async function renovar(): Promise<boolean> {
  const tokens = leerTokens()
  if (!tokens) return false
  try {
    const respuesta = await fetch(`${BASE}/api/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: tokens.refreshToken, dispositivo_id: dispositivoId() }),
    })
    if (!respuesta.ok) {
      // Refresh caducado, revocado o reutilizado: la sesión ha terminado
      if (respuesta.status === 401) borrarTokens()
      return false
    }
    const cuerpo = (await respuesta.json()) as Esquemas['ApiResponseRefreshResponse']
    const datos = cuerpo.data
    if (!datos?.access_token || !datos.refresh_token) return false
    guardarTokens({ accessToken: datos.access_token, refreshToken: datos.refresh_token })
    return true
  } catch {
    return false // sin conexión: se conserva la sesión
  }
}

function conToken(peticion: Request): Request {
  const tokens = leerTokens()
  if (!tokens) return peticion
  const cabeceras = new Headers(peticion.headers)
  cabeceras.set('Authorization', `Bearer ${tokens.accessToken}`)
  return new Request(peticion, { headers: cabeceras })
}

/** fetch con el token de la sesión (y su renovación); para lo que no es JSON: subidas y descargas. */
export async function fetchConSesion(peticion: Request): Promise<Response> {
  const reintento = peticion.clone()
  const tokens = leerTokens()
  if (tokens && caducaPronto(tokens.accessToken)) {
    await renovarUnaVez()
  }
  const respuesta = await fetch(conToken(peticion))
  if (respuesta.status === 401 && tokens && (await renovarUnaVez())) {
    return fetch(conToken(reintento))
  }
  // Los permisos van dentro del token: si la junta cambia un perfil (o llega una sección nueva), el token viejo
  // aún no los tiene. Se renueva una vez y se repite, para que el cambio valga sin cerrar sesión.
  if (respuesta.status === 403 && tokens && (await faltanPermisosEnToken(respuesta)) && (await renovarUnaVez())) {
    return fetch(conToken(reintento))
  }
  return respuesta
}

async function faltanPermisosEnToken(respuesta: Response): Promise<boolean> {
  try {
    const cuerpo = await respuesta.clone().json()
    return cuerpo?.error === 'SIN_PERMISOS'
  } catch {
    return false
  }
}

export const api = createClient<paths>({ baseUrl: BASE, fetch: fetchConSesion })

type Resultado<T> = { data?: { data?: T; pagination?: { hasMore?: boolean } }; error?: unknown; response: Response }

/**
 * Devuelve `data` del envoltorio ApiResponse o lanza ErrorApi con el código y el mensaje del backend.
 * Uso: `const yo = await pedir(api.GET('/api/auth/me'))`
 */
export async function pedir<T>(llamada: Promise<Resultado<T>>): Promise<T> {
  return (await pedirPagina(llamada)).datos
}

/** Como `pedir`, pero también dice si hay más páginas (listados paginados). */
export async function pedirPagina<T>(llamada: Promise<Resultado<T>>): Promise<{ datos: T; hayMas: boolean }> {
  let resultado: Resultado<T>
  try {
    resultado = await llamada
  } catch {
    throw new ErrorApi(0, 'SIN_CONEXION', 'No hay conexión con el servidor. Inténtalo de nuevo.')
  }
  const { data, error, response } = resultado
  if (!response.ok) {
    const cuerpo = error as Partial<Esquemas['RespuestaError']> | undefined
    throw new ErrorApi(
      response.status,
      cuerpo?.error ?? 'ERROR',
      cuerpo?.message ?? 'Algo ha ido mal. Inténtalo de nuevo.',
    )
  }
  return { datos: data?.data as T, hayMas: Boolean(data?.pagination?.hasMore) }
}
