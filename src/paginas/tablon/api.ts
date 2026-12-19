import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, pedir, pedirPagina, type Esquemas } from '../../api/cliente'

export type Noticia = Esquemas['NoticiaResponseDto']
export type DatosNoticia = {
  titulo: string
  subtitulo?: string
  contenido: string
  pie?: string
  fijada: boolean
  publicar?: boolean
  imagenes: number[]
}

const CLAVE = 'tablon'
const POR_PAGINA = 15

export function useTablon() {
  return useInfiniteQuery({
    queryKey: [CLAVE, 'publicadas'],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      pedirPagina(api.GET('/api/news', { params: { query: { page: pageParam, pageSize: POR_PAGINA } } })),
    getNextPageParam: (ultima, todas) => (ultima.hayMas ? todas.length + 1 : undefined),
    select: (d) => d.pages.flatMap((p) => p.datos ?? []),
  })
}

/** La primera del tablón (fijada o la más reciente), para la portada. */
export function useUltimoAviso(activo: boolean) {
  return useQuery({
    queryKey: [CLAVE, 'ultimo'],
    enabled: activo,
    queryFn: () => pedir(api.GET('/api/news', { params: { query: { page: 1, pageSize: 1 } } })),
    select: (d) => d?.[0],
  })
}

export function useBorradores(activo: boolean) {
  return useQuery({
    queryKey: [CLAVE, 'borradores'],
    enabled: activo,
    queryFn: () => pedir(api.GET('/api/news/borradores', { params: { query: { pageSize: 50 } } })),
  })
}

export function useNoticia(id: number) {
  return useQuery({
    queryKey: [CLAVE, 'noticia', id],
    queryFn: () => pedir(api.GET('/api/news/{id}', { params: { path: { id } } })),
  })
}

function useInvalidar() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries({ queryKey: [CLAVE] })
}

export function useGuardarNoticia() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: ({ id, ...body }: DatosNoticia & { id?: number }) =>
      id
        ? pedir(api.PUT('/api/news/{id}', { params: { path: { id } }, body }))
        : pedir(api.POST('/api/news', { body })),
    onSettled: invalidar,
  })
}

export function usePublicar() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: ({ id, publicar }: { id: number; publicar: boolean }) =>
      publicar
        ? pedir(api.PUT('/api/news/{id}/publish', { params: { path: { id } } }))
        : pedir(api.DELETE('/api/news/{id}/publish', { params: { path: { id } } })),
    onSettled: invalidar,
  })
}

export function useBorrarNoticia() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: (id: number) => pedir(api.DELETE('/api/news/{id}', { params: { path: { id } } })),
    onSettled: invalidar,
  })
}
