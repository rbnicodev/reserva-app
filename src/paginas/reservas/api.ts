import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, pedir, type Esquemas } from '../../api/cliente'
import { finDeMes, hoy, type Dia } from '../../lib/fechas'

export type ReservaDia = Esquemas['ReservaDayResponseDto'] & { fechaReserva: Dia }

const CLAVE = 'reservas-dia'

/** Reservas activas del local en el mes que empieza en `mes`. */
export function useReservasDelMes(mes: Dia) {
  return useQuery({
    queryKey: [CLAVE, 'mes', mes],
    queryFn: async () =>
      (await pedir(
        api.GET('/api/reservations/day', {
          params: { query: { desde: mes, hasta: finDeMes(mes), pageSize: 100 } },
        }),
      )) as ReservaDia[],
    placeholderData: (anterior) => anterior,
  })
}

/** Próximas reservas del usuario, de la más cercana a la más lejana. */
export function useMisProximas(usuarioId: number | undefined) {
  return useQuery({
    queryKey: [CLAVE, 'mias', usuarioId],
    enabled: usuarioId !== undefined,
    queryFn: async () => {
      const todas = (await pedir(
        api.GET('/api/reservations/day/usuario/{usuarioId}', {
          params: { path: { usuarioId: usuarioId! }, query: { pageSize: 100 } },
        }),
      )) as ReservaDia[]
      const desde = hoy()
      return todas.filter((r) => r.fechaReserva >= desde).sort((a, b) => a.fechaReserva.localeCompare(b.fechaReserva))
    },
  })
}

export function useReservar() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (v: { fecha: Dia; descripcion?: string }) =>
      pedir(
        api.POST('/api/reservations/day', {
          body: { fechaReserva: v.fecha, descripcion: v.descripcion || undefined },
        }),
      ),
    onSettled: () => qc.invalidateQueries({ queryKey: [CLAVE] }),
  })
}

export function useCancelar() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => pedir(api.DELETE('/api/reservations/day/{id}', { params: { path: { id } } })),
    onSettled: () => qc.invalidateQueries({ queryKey: [CLAVE] }),
  })
}

export type DiaComun = Esquemas['DiaComunDto'] & { fecha: Dia }

/** Días comunes (fiestas, reuniones...) del mes que empieza en `mes`. */
export function useDiasComunes(mes: Dia) {
  return useQuery({
    queryKey: [CLAVE, 'comunes', mes],
    queryFn: async () =>
      (await pedir(
        api.GET('/api/reservations/dias-comunes', { params: { query: { desde: mes, hasta: finDeMes(mes) } } }),
      )) as DiaComun[],
    placeholderData: (anterior) => anterior,
  })
}

export function useMarcarComun() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (v: { fecha: Dia; titulo: string }) =>
      pedir(api.POST('/api/reservations/dias-comunes', { body: { fecha: v.fecha, titulo: v.titulo } })),
    onSettled: () => qc.invalidateQueries({ queryKey: [CLAVE] }),
  })
}

export function useQuitarComun() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) =>
      pedir(api.DELETE('/api/reservations/dias-comunes/{id}', { params: { path: { id } } })),
    onSettled: () => qc.invalidateQueries({ queryKey: [CLAVE] }),
  })
}

/** Reservas por aprobar del local (solo con reservations.aprobar). */
export function usePendientesDeAprobar(activo: boolean) {
  return useQuery({
    queryKey: [CLAVE, 'pendientes'],
    enabled: activo,
    queryFn: async () => (await pedir(api.GET('/api/reservations/day/pendientes'))) as ReservaDia[],
    refetchInterval: 60_000,
  })
}

export function useAprobar() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: number) =>
      pedir(api.POST('/api/reservations/day/{id}/aprobar', { params: { path: { id } } })),
    onSettled: () => qc.invalidateQueries({ queryKey: [CLAVE] }),
  })
}

export function useRechazar() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (v: { id: number; motivo: string }) =>
      pedir(api.POST('/api/reservations/day/{id}/rechazar', { params: { path: { id: v.id } }, body: { motivo: v.motivo } })),
    onSettled: () => qc.invalidateQueries({ queryKey: [CLAVE] }),
  })
}
