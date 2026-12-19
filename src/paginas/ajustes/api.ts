import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, pedir, type Esquemas } from '../../api/cliente'

export type Local = Esquemas['LocalResponseDto']
export type DatosAsociacion = Esquemas['DatosAsociacionDto']
export type Perfil = Esquemas['PerfilDto']
export type Parametro = Esquemas['ParametroDto']

export function useMiLocal() {
  return useQuery({ queryKey: ['ajustes', 'local'], queryFn: () => pedir(api.GET('/api/locales/mio')) })
}

export function useGuardarLocal() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (datos: DatosAsociacion) => pedir(api.PUT('/api/locales/mio', { body: datos })),
    onSuccess: (local) => {
      qc.setQueryData(['ajustes', 'local'], local)
      // El nombre del local aparece en la cabecera de inicio
      void qc.invalidateQueries({ queryKey: ['yo'] })
    },
  })
}

export function useParametros() {
  return useQuery({ queryKey: ['ajustes', 'parametros'], queryFn: () => pedir(api.GET('/api/parametros')) })
}

export function useGuardarParametros() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (cambios: Record<string, string>) => {
      for (const [clave, valor] of Object.entries(cambios)) {
        await pedir(api.PUT('/api/parametros/{clave}', { params: { path: { clave } }, body: { valor } }))
      }
    },
    onSettled: () => Promise.all([
      qc.invalidateQueries({ queryKey: ['ajustes', 'parametros'] }),
      qc.invalidateQueries({ queryKey: ['tesoreria'] }),
      qc.invalidateQueries({ queryKey: ['mesas'] }),
    ]),
  })
}

export function usePerfilesLocal() {
  return useQuery({ queryKey: ['socios', 'perfiles'], queryFn: () => pedir(api.GET('/api/perfiles')) })
}

export function useGuardarPerfil() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, datos }: { id?: number; datos: Esquemas['GuardarPerfilDto'] }) =>
      id
        ? pedir(api.PUT('/api/perfiles/{id}', { params: { path: { id } }, body: datos }))
        : pedir(api.POST('/api/perfiles', { body: datos })),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['socios'] }),
  })
}

export function useBorrarPerfil() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => pedir(api.DELETE('/api/perfiles/{id}', { params: { path: { id } } })),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['socios'] }),
  })
}
