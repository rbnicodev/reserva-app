import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, ErrorApi, fetchConSesion, pedir, pedirPagina, type Esquemas } from '../../api/cliente'
import { subirAdjunto } from '../../api/adjuntos'

export type Movimiento = Esquemas['MovimientoResponse']
export type Cuenta = Esquemas['CuentaResponse']
export type Categoria = Esquemas['CategoriaResponse']
export type SocioSaldo = Esquemas['SocioSaldoResponse']
export type Resumen = Esquemas['ResumenResponse']
export type DatosMovimiento = Esquemas['MovimientoRequest']
export type GastoFijo = Esquemas['GastoFijoResponse']
export type PagoPendiente = Esquemas['PagoPendienteResponse']
export type TipoMovimiento = 'INGRESO' | 'GASTO' | 'TRASPASO' | 'CARGO' | 'ABONO' | 'COBRO' | 'GASTO_SOCIO' | 'PAGO_SOCIO'

const CLAVE = 'tesoreria'
const BASE = import.meta.env.VITE_API_URL ?? ''
const POR_PAGINA = 25

export type FiltroLibro = {
  tipo?: TipoMovimiento
  estado?: 'PENDIENTE'
  usuarioId?: number
  cuentaId?: number
  categoriaId?: number
  desde?: string
  hasta?: string
  anulados?: boolean
}

// ========== Socio ==========

export function useMiCuenta() {
  return useQuery({
    queryKey: [CLAVE, 'mi-cuenta'],
    queryFn: () => pedir(api.GET('/api/tesoreria/mi-cuenta')),
  })
}

export function useMisMovimientos() {
  return useInfiniteQuery({
    queryKey: [CLAVE, 'mis-movimientos'],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      pedirPagina(api.GET('/api/tesoreria/mi-cuenta/movimientos', { params: { query: { page: pageParam, pageSize: POR_PAGINA } } })),
    getNextPageParam: (ultima, todas) => (ultima.hayMas ? todas.length + 1 : undefined),
    select: (d) => d.pages.flatMap((p) => p.datos ?? []),
  })
}

export function useCategorias() {
  return useQuery({
    queryKey: [CLAVE, 'categorias'],
    queryFn: () => pedir(api.GET('/api/tesoreria/categorias')),
    staleTime: 5 * 60_000,
  })
}

export function useMovimiento(id: number) {
  return useQuery({
    queryKey: [CLAVE, 'movimiento', id],
    queryFn: () => pedir(api.GET('/api/tesoreria/movimientos/{id}', { params: { path: { id } } })),
  })
}

// ========== Tesorero ==========

export function useResumen(anio: number, activo = true) {
  return useQuery({
    queryKey: [CLAVE, 'resumen', anio],
    enabled: activo,
    queryFn: () => pedir(api.GET('/api/tesoreria/resumen', { params: { query: { anio } } })),
  })
}

export function useCuentas() {
  return useQuery({
    queryKey: [CLAVE, 'cuentas'],
    queryFn: () => pedir(api.GET('/api/tesoreria/cuentas')),
  })
}

export function useLibro(filtro: FiltroLibro, activo = true) {
  return useInfiniteQuery({
    queryKey: [CLAVE, 'libro', filtro],
    enabled: activo,
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      pedirPagina(
        api.GET('/api/tesoreria/movimientos', { params: { query: { ...filtro, page: pageParam, pageSize: POR_PAGINA } } }),
      ),
    getNextPageParam: (ultima, todas) => (ultima.hayMas ? todas.length + 1 : undefined),
    select: (d) => d.pages.flatMap((p) => p.datos ?? []),
  })
}

export function useSocios(activo = true) {
  return useQuery({
    queryKey: [CLAVE, 'socios'],
    enabled: activo,
    queryFn: () => pedir(api.GET('/api/tesoreria/socios')),
  })
}

export function useSocio(id: number) {
  return useQuery({
    queryKey: [CLAVE, 'socio', id],
    queryFn: () => pedir(api.GET('/api/tesoreria/socios/{id}', { params: { path: { id } } })),
  })
}

/** Cobros (no anulados) de un día, para la mesa de cobro. Con 100 basta: es más que socios hay. */
export function useCobrosDelDia(fecha: string, activo = true) {
  return useQuery({
    queryKey: [CLAVE, 'cobros-del-dia', fecha],
    enabled: activo,
    queryFn: () =>
      pedirPagina(api.GET('/api/tesoreria/movimientos', {
        params: { query: { tipo: 'COBRO', desde: fecha, hasta: fecha, page: 1, pageSize: 100 } },
      })).then((p) => p.datos ?? []),
  })
}

/** Tras cualquier cambio se refresca todo lo de tesorería: saldos y listados dependen unos de otros. */
function useInvalidar() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries({ queryKey: [CLAVE] })
}

export function useApuntar() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: (body: DatosMovimiento) => pedir(api.POST('/api/tesoreria/movimientos', { body })),
    onSettled: invalidar,
  })
}

/** Cargo o abono a uno, varios o todos los socios a la vez. */
export function useCargarASocios() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: ({ abono, ...body }: Esquemas['CargoMasivoRequest'] & { abono?: boolean }) =>
      pedir(abono ? api.POST('/api/tesoreria/abonos', { body }) : api.POST('/api/tesoreria/cargos', { body })),
    onSettled: invalidar,
  })
}

export function useComunicarGasto() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: (body: Esquemas['GastoSocioRequest']) => pedir(api.POST('/api/tesoreria/mi-cuenta/gastos', { body })),
    onSettled: invalidar,
  })
}

export function useRetirarGasto() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: (id: number) => pedir(api.DELETE('/api/tesoreria/mi-cuenta/gastos/{id}', { params: { path: { id } } })),
    onSettled: invalidar,
  })
}

export function useAnular() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: ({ id, motivo }: { id: number; motivo: string }) =>
      pedir(api.POST('/api/tesoreria/movimientos/{id}/anular', { params: { path: { id } }, body: { motivo } })),
    onSettled: invalidar,
  })
}

export function useAprobar() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: ({ id, ...body }: { id: number; categoriaId: number; cuentaId?: number }) =>
      pedir(api.POST('/api/tesoreria/movimientos/{id}/aprobar', { params: { path: { id } }, body })),
    onSettled: invalidar,
  })
}

export function useRechazar() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: ({ id, motivo }: { id: number; motivo: string }) =>
      pedir(api.POST('/api/tesoreria/movimientos/{id}/rechazar', { params: { path: { id } }, body: { motivo } })),
    onSettled: invalidar,
  })
}

export function useAdjuntar() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: ({ id, adjuntoId }: { id: number; adjuntoId?: number }) =>
      pedir(api.PUT('/api/tesoreria/movimientos/{id}/adjunto', { params: { path: { id } }, body: { adjuntoId } })),
    onSettled: invalidar,
  })
}

export function useGuardarCuenta() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: ({ id, ...body }: Esquemas['CuentaRequest'] & { id?: number }) =>
      id
        ? pedir(api.PUT('/api/tesoreria/cuentas/{id}', { params: { path: { id } }, body }))
        : pedir(api.POST('/api/tesoreria/cuentas', { body })),
    onSettled: invalidar,
  })
}

export function useGastosFijos() {
  return useQuery({
    queryKey: [CLAVE, 'gastos-fijos'],
    queryFn: () => pedir(api.GET('/api/tesoreria/gastos-fijos')),
  })
}

export function useGuardarGastoFijo() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: ({ id, ...body }: Esquemas['GastoFijoRequest'] & { id?: number }) =>
      id
        ? pedir(api.PUT('/api/tesoreria/gastos-fijos/{id}', { params: { path: { id } }, body }))
        : pedir(api.POST('/api/tesoreria/gastos-fijos', { body })),
    onSettled: invalidar,
  })
}

export function useBorrarGastoFijo() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: (id: number) => pedir(api.DELETE('/api/tesoreria/gastos-fijos/{id}', { params: { path: { id } } })),
    onSettled: invalidar,
  })
}

/** Lo que el local debe pagar (gastos fijos no domiciliados) y aún no ha salido de ninguna cuenta. */
export function usePagosPendientes(activo = true) {
  return useQuery({
    queryKey: [CLAVE, 'pagos-pendientes'],
    enabled: activo,
    queryFn: () => pedir(api.GET('/api/tesoreria/pagos-pendientes')),
  })
}

export function usePagarPendiente() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: ({ id, ...body }: Esquemas['PagarPendienteRequest'] & { id: number }) =>
      pedir(api.POST('/api/tesoreria/pagos-pendientes/{id}/pagar', { params: { path: { id } }, body })),
    onSettled: invalidar,
  })
}

export function useDescartarPendiente() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: ({ id, motivo }: { id: number; motivo: string }) =>
      pedir(api.POST('/api/tesoreria/pagos-pendientes/{id}/descartar', { params: { path: { id } }, body: { motivo } })),
    onSettled: invalidar,
  })
}

export function useGuardarCategoria() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: ({ id, ...body }: Esquemas['CategoriaRequest'] & { id?: number }) =>
      id
        ? pedir(api.PUT('/api/tesoreria/categorias/{id}', { params: { path: { id } }, body }))
        : pedir(api.POST('/api/tesoreria/categorias', { body })),
    onSettled: invalidar,
  })
}

export function useCuota() {
  return useQuery({
    queryKey: [CLAVE, 'cuota'],
    queryFn: () => pedir(api.GET('/api/tesoreria/cuota')),
  })
}

export function useFijarCuota() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: (body: Esquemas['CuotaRequest']) => pedir(api.PUT('/api/tesoreria/cuota', { body })),
    onSettled: invalidar,
  })
}

export function useFijarDiaCuota() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (dia: number) => pedir(api.PUT('/api/tesoreria/cuota/dia-carga', { body: { dia } })),
    onSuccess: (datos) => qc.setQueryData([CLAVE, 'cuota'], datos),
  })
}

export function useExencion() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: ({ id, exento }: { id: number; exento: boolean }) =>
      pedir(api.PUT('/api/tesoreria/socios/{id}/exencion', { params: { path: { id } }, body: { exento } })),
    onSettled: invalidar,
  })
}

// ========== Justificantes ==========

export { useArchivo } from '../../api/adjuntos'

export const subirJustificante = (archivo: File) => subirAdjunto(archivo, 'TESORERIA')

export type FormatoExportacion = 'xlsx' | 'pdf'

/** Contabilidad del periodo generada por el servidor (Excel o PDF) como archivo listo para guardar o compartir. */
export async function exportarContabilidad(formato: FormatoExportacion, desde: string, hasta: string): Promise<File> {
  const parametros = new URLSearchParams({ formato, desde, hasta })
  let respuesta: Response
  try {
    respuesta = await fetchConSesion(new Request(`${BASE}/api/tesoreria/exportar?${parametros}`))
  } catch {
    throw new ErrorApi(0, 'SIN_CONEXION', 'No hay conexión con el servidor. Inténtalo de nuevo.')
  }
  if (!respuesta.ok) {
    const cuerpo = await respuesta.json().catch(() => ({}))
    throw new ErrorApi(respuesta.status, cuerpo.error ?? 'ERROR', cuerpo.message ?? 'No se ha podido generar el archivo.')
  }
  const nombre = /filename="([^"]+)"/.exec(respuesta.headers.get('Content-Disposition') ?? '')?.[1]
    ?? `contabilidad-${desde}-a-${hasta}.${formato}`
  const blob = await respuesta.blob()
  return new File([blob], nombre, { type: blob.type })
}

export function useAvisoDeudas(activo = true) {
  return useQuery({
    queryKey: [CLAVE, 'aviso-deudas'],
    enabled: activo,
    queryFn: () => pedir(api.GET('/api/tesoreria/aviso-deudas')),
  })
}

export function useFijarAvisoDeudas() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (dia: number) => pedir(api.PUT('/api/tesoreria/aviso-deudas', { body: { dia } })),
    onSuccess: (datos) => qc.setQueryData([CLAVE, 'aviso-deudas'], datos),
  })
}

export const enviarAvisoDeudas = () => pedir(api.POST('/api/tesoreria/aviso-deudas/enviar'))
