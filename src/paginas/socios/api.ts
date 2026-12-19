import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, pedir, pedirPagina, type Esquemas } from '../../api/cliente'

export type Socio = Esquemas['UsuarioResponseDto']
export type DatosSocio = Esquemas['CrearUsuarioDto'] & Esquemas['ActualizarUsuarioDto']

const CLAVE = 'socios'

/** Todos los socios activos (o los dados de baja). Un local tiene pocos: se piden todas las páginas. */
export function useListaSocios(bajas = false, activo = true) {
  return useQuery({
    queryKey: [CLAVE, 'lista', bajas],
    enabled: activo,
    queryFn: async () => {
      const todos: Socio[] = []
      for (let page = 1; ; page++) {
        const { datos, hayMas } = await pedirPagina(
          api.GET('/api/users', { params: { query: { page, pageSize: 100, bajas } } }),
        )
        todos.push(...(datos ?? []))
        if (!hayMas) return todos
      }
    },
  })
}

export function useFichaSocio(id: number) {
  return useQuery({
    queryKey: [CLAVE, 'ficha', id],
    queryFn: () => pedir(api.GET('/api/users/{id}', { params: { path: { id } } })),
  })
}

export function usePerfiles(activo = true) {
  return useQuery({
    queryKey: [CLAVE, 'perfiles'],
    enabled: activo,
    staleTime: 5 * 60_000,
    queryFn: () => pedir(api.GET('/api/perfiles')),
  })
}

function useInvalidar() {
  const qc = useQueryClient()
  return () => Promise.all([qc.invalidateQueries({ queryKey: [CLAVE] }), qc.invalidateQueries({ queryKey: ['tesoreria'] })])
}

export function useCrearSocio() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: (datos: Esquemas['CrearUsuarioDto']) => pedir(api.POST('/api/users', { body: datos })),
    onSuccess: invalidar,
  })
}

export function useActualizarSocio() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: ({ id, datos }: { id: number; datos: Esquemas['ActualizarUsuarioDto'] }) =>
      pedir(api.PUT('/api/users/{id}', { params: { path: { id } }, body: datos })),
    onSuccess: invalidar,
  })
}

export function useDarDeBaja() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: (id: number) => pedir(api.DELETE('/api/users/{id}', { params: { path: { id } } })),
    onSuccess: invalidar,
  })
}

export function useReenviarEnlace() {
  return useMutation({
    mutationFn: (id: number) => pedir(api.POST('/api/users/{id}/enlace-acceso', { params: { path: { id } } })),
  })
}
