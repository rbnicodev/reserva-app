import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, ErrorApi, fetchConSesion, pedir, pedirPagina, type Esquemas } from '../../api/cliente'

export type Movimiento = Esquemas['MovimientoResponse']
export type Cuenta = Esquemas['CuentaResponse']
export type Categoria = Esquemas['CategoriaResponse']
export type SocioSaldo = Esquemas['SocioSaldoResponse']
export type Resumen = Esquemas['ResumenResponse']
export type DatosMovimiento = Esquemas['MovimientoRequest']
export type TipoMovimiento = 'INGRESO' | 'GASTO' | 'TRASPASO' | 'CARGO' | 'COBRO' | 'GASTO_SOCIO' | 'PAGO_SOCIO'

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

export function useCargarASocios() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: (body: Esquemas['CargoMasivoRequest']) => pedir(api.POST('/api/tesoreria/cargos', { body })),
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

export function useFijarCuota() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: (importe: number) => pedir(api.PUT('/api/tesoreria/cuota', { body: { importe } })),
    onSettled: invalidar,
  })
}

export function useGenerarCuotas() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: (periodo: string) => pedir(api.POST('/api/tesoreria/cuotas/generar', { body: { periodo } })),
    onSettled: invalidar,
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

const LADO_MAXIMO = 1600

/**
 * Reduce una foto a 1600 px de lado y JPEG antes de subirla: una foto de móvil pasa de 4-8 MB a unos 300 KB.
 * Si el navegador no sabe leerla (HEIC en Android, PDF...), se sube tal cual.
 */
async function comprimir(archivo: File): Promise<Blob> {
  if (!archivo.type.startsWith('image/') || archivo.type === 'image/gif') return archivo
  try {
    const imagen = await createImageBitmap(archivo)
    const escala = Math.min(1, LADO_MAXIMO / Math.max(imagen.width, imagen.height))
    if (escala === 1 && archivo.size < 1_000_000) return archivo
    const lienzo = document.createElement('canvas')
    lienzo.width = Math.round(imagen.width * escala)
    lienzo.height = Math.round(imagen.height * escala)
    lienzo.getContext('2d')!.drawImage(imagen, 0, 0, lienzo.width, lienzo.height)
    const blob = await new Promise<Blob | null>((ok) => lienzo.toBlob(ok, 'image/jpeg', 0.82))
    return blob && blob.size < archivo.size ? blob : archivo
  } catch {
    return archivo
  }
}

export async function subirJustificante(archivo: File): Promise<Esquemas['AdjuntoResponse']> {
  const contenido = await comprimir(archivo)
  const nombre = contenido === archivo ? archivo.name : archivo.name.replace(/\.[^.]+$/, '') + '.jpg'
  const formulario = new FormData()
  formulario.append('archivo', contenido, nombre)
  formulario.append('ambito', 'TESORERIA')
  let respuesta: Response
  try {
    respuesta = await fetchConSesion(new Request(`${BASE}/api/adjuntos`, { method: 'POST', body: formulario }))
  } catch {
    throw new ErrorApi(0, 'SIN_CONEXION', 'No hay conexión con el servidor. Inténtalo de nuevo.')
  }
  const cuerpo = await respuesta.json().catch(() => ({}))
  if (!respuesta.ok) {
    throw new ErrorApi(respuesta.status, cuerpo.error ?? 'ERROR', cuerpo.message ?? 'No se ha podido subir el archivo.')
  }
  return cuerpo.data
}

/** El archivo como URL local (blob), porque la descarga necesita el token. */
export function useArchivo(id?: number) {
  return useQuery({
    queryKey: ['adjunto', id],
    enabled: Boolean(id),
    staleTime: Infinity,
    queryFn: async () => {
      const respuesta = await fetchConSesion(new Request(`${BASE}/api/adjuntos/${id}`))
      if (!respuesta.ok) throw new ErrorApi(respuesta.status, 'NO_ENCONTRADO', 'No se ha podido abrir el justificante')
      const blob = await respuesta.blob()
      return { url: URL.createObjectURL(blob), tipo: blob.type }
    },
  })
}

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
