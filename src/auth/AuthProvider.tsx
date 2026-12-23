import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api, pedir, type Esquemas } from '../api/cliente'
import { desactivar, sincronizar } from '../lib/push'
import { olvidarTema } from '../lib/tema'
import { borrarTokens, dispositivoId, escucharTokens, guardarTokens, leerTokens } from './sesion'

export type Yo = Esquemas['MeResponse']

interface ContextoAuth {
  /** cargando: hay tokens pero aún no se sabe quién es el usuario; error: no se pudo saber (sin conexión) */
  estado: 'cargando' | 'error' | 'anonimo' | 'autenticado'
  reintentar: () => void
  yo: Yo | undefined
  /** El god, ninguno: administra la plataforma y no entra en las secciones de los socios (igual que en el backend). Sin permisos que pedir, true. */
  tiene: (...permisos: string[]) => boolean
  entrar: (email: string, password: string) => Promise<void>
  /** Tras un login OAuth o un restablecimiento que ya devuelve tokens */
  iniciarConTokens: (accessToken: string, refreshToken: string) => void
  salir: () => Promise<void>
}

const Contexto = createContext<ContextoAuth | null>(null)
const CLAVE_YO = ['yo'] as const

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [conSesion, setConSesion] = useState(() => leerTokens() !== null)

  useEffect(
    () =>
      escucharTokens((tokens) => {
        setConSesion(tokens !== null)
        if (!tokens) {
          queryClient.clear()
          olvidarTema()
        }
      }),
    [queryClient],
  )

  const consultaYo = useQuery({
    queryKey: CLAVE_YO,
    queryFn: () => pedir(api.GET('/api/auth/me')),
    enabled: conSesion,
    staleTime: 5 * 60_000,
    retry: (fallos, error) => fallos < 2 && !('estado' in error && error.estado === 401),
  })

  const iniciarConTokens = useCallback(
    (accessToken: string, refreshToken: string) => {
      guardarTokens({ accessToken, refreshToken })
      void queryClient.invalidateQueries({ queryKey: CLAVE_YO })
    },
    [queryClient],
  )

  const entrar = useCallback(
    async (email: string, password: string) => {
      const sesion = await pedir(
        api.POST('/api/auth/login', { body: { email, password, dispositivo_id: dispositivoId() } }),
      )
      iniciarConTokens(sesion.access_token!, sesion.refresh_token!)
    },
    [iniciarConTokens],
  )

  const salir = useCallback(async () => {
    // Si no, este dispositivo seguiría recibiendo las del usuario que se va
    await desactivar().catch(() => undefined)
    try {
      await api.POST('/api/auth/logout')
    } catch {
      // Sin conexión: la sesión se cierra igualmente en este dispositivo
    }
    borrarTokens()
  }, [])

  const yo = consultaYo.data
  const socio = yo && !yo.es_god ? yo.usuario_id : undefined
  useEffect(() => {
    // El navegador puede cambiar la suscripción por su cuenta, y puede haber entrado otro socio en este móvil
    if (socio) sincronizar().catch(() => undefined)
  }, [socio])
  const valor = useMemo<ContextoAuth>(() => {
    const permisos = new Set(yo?.permissions ?? [])
    return {
      estado: !conSesion ? 'anonimo' : yo ? 'autenticado' : consultaYo.isError ? 'error' : 'cargando',
      reintentar: () => void consultaYo.refetch(),
      yo,
      tiene: (...requeridos) =>
        !yo?.es_god && (requeridos.length === 0 || requeridos.some((p) => permisos.has(p))),
      entrar,
      iniciarConTokens,
      salir,
    }
  }, [conSesion, yo, consultaYo, entrar, iniciarConTokens, salir])

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

export function useAuth(): ContextoAuth {
  const contexto = useContext(Contexto)
  if (!contexto) throw new Error('useAuth fuera de AuthProvider')
  return contexto
}
