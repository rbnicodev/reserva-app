import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, pedir, type Esquemas } from '../../api/cliente'

export type TurnoProximo = Esquemas['TurnoProximoResponse']
export type Menu = Esquemas['MenuMesaResponse']
export type Plato = Esquemas['PlatoMesaResponse']
export type ReservaMesa = Esquemas['ReservaMesaResponse']
export type Comensal = { entranteId?: number; principalId?: number; postreId?: number }
export type Modo = 'LIBRE' | 'SOLO_AUMENTAR' | 'CERRADA'
export type TipoPlato = 'entrante' | 'principal' | 'postre'

const CLAVE = 'mesas'

export function useProximos() {
  return useQuery({
    queryKey: [CLAVE, 'proximos'],
    queryFn: () => pedir(api.GET('/api/mesas/turnos/proximos')),
  })
}

/** Un turno de los próximos (de la misma consulta, sin pedirlo aparte). */
export function useTurno(id: number) {
  const consulta = useProximos()
  return { ...consulta, data: consulta.data?.find((t) => t.id === id) }
}

export function useMenu(turnoId: number) {
  return useQuery({
    queryKey: [CLAVE, 'menu', turnoId],
    queryFn: () => pedir(api.GET('/api/mesas/turnos/{id}/menu', { params: { path: { id: turnoId } } })),
  })
}

export function useMisReservas() {
  return useQuery({
    queryKey: [CLAVE, 'mias'],
    queryFn: () => pedir(api.GET('/api/mesas/reservas/mias')),
  })
}

export function useReservasDeTurno(turnoId: number, activo: boolean) {
  return useQuery({
    queryKey: [CLAVE, 'reservas-turno', turnoId],
    enabled: activo,
    queryFn: () => pedir(api.GET('/api/mesas/turnos/{id}/reservas', { params: { path: { id: turnoId } } })),
  })
}

function useInvalidar() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries({ queryKey: [CLAVE] })
}

export interface DatosReserva {
  ninos: number
  comensales: Comensal[]
  usuarioId?: number
}

export function useGuardarReserva(turnoId: number) {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: ({ reservaId, datos }: { reservaId?: number; datos: DatosReserva }) =>
      reservaId
        ? pedir(api.PUT('/api/mesas/reservas/{id}', { params: { path: { id: reservaId } }, body: datos }))
        : pedir(api.POST('/api/mesas/turnos/{id}/reservas', { params: { path: { id: turnoId } }, body: datos })),
    onSettled: invalidar,
  })
}

export function useBorrarReserva() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: (id: number) => pedir(api.DELETE('/api/mesas/reservas/{id}', { params: { path: { id } } })),
    onSettled: invalidar,
  })
}

// ---- Gestión (cuartelero) ----

export function useGuardarPrecios(turnoId: number) {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: (p: { adulto: number; nino: number }) =>
      pedir(api.PUT('/api/mesas/turnos/{id}/menu/precios', {
        params: { path: { id: turnoId } },
        body: { precioMenuAdulto: p.adulto, precioMenuNino: p.nino },
      })),
    onSettled: invalidar,
  })
}

export function useGuardarPlato(turnoId: number) {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: ({ id, tipo, nombre, descripcion, disponible }: {
      id?: number; tipo: TipoPlato; nombre: string; descripcion?: string; disponible?: boolean
    }) =>
      id
        ? pedir(api.PUT('/api/mesas/platos/{id}', {
            params: { path: { id } },
            body: { tipo, nombre, descripcion, disponible: disponible ?? true },
          }))
        : pedir(api.POST('/api/mesas/turnos/{id}/menu/platos', {
            params: { path: { id: turnoId } },
            body: { tipo, nombre, descripcion },
          })),
    onSettled: invalidar,
  })
}

export function useBorrarPlato() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: (id: number) => pedir(api.DELETE('/api/mesas/platos/{id}', { params: { path: { id } } })),
    onSettled: invalidar,
  })
}

export function useSocios(activo: boolean) {
  return useQuery({
    queryKey: ['socios'],
    enabled: activo,
    staleTime: 5 * 60_000,
    queryFn: () => pedir(api.GET('/api/users', { params: { query: { pageSize: 100 } } })),
  })
}
