import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, pedir, type Esquemas } from '../../api/cliente'

export type Producto = Esquemas['ProductoResponse']
export type MovimientoInventario = Esquemas['MovimientoInventarioResponse']
export type Pendiente = Esquemas['PendienteResponse']
export type DatosProducto = Esquemas['ProductoRequest']

const CLAVE = 'inventario'

/** Gastar o reponer cambia también la cuenta del socio en tesorería. */
function useInvalidar() {
  const qc = useQueryClient()
  return () => Promise.all([
    qc.invalidateQueries({ queryKey: [CLAVE] }),
    qc.invalidateQueries({ queryKey: ['tesoreria'] }),
  ])
}

export function useProductos(inactivos = false) {
  return useQuery({
    queryKey: [CLAVE, 'productos', inactivos],
    queryFn: () => pedir(api.GET('/api/inventario/productos', { params: { query: { inactivos } } })),
  })
}

export function useMovimientosInventario(filtro: { productoId?: number; usuarioId?: number; pageSize?: number } = {}, activo = true) {
  return useQuery({
    queryKey: [CLAVE, 'movimientos', filtro],
    queryFn: () => pedir(api.GET('/api/inventario/movimientos', { params: { query: { ...filtro, pageSize: filtro.pageSize ?? 30 } } })),
    enabled: activo,
  })
}

export function usePendientes(todos = false, activo = true) {
  return useQuery({
    queryKey: [CLAVE, 'pendientes', todos],
    queryFn: () => pedir(api.GET('/api/inventario/pendientes', { params: { query: { todos } } })),
    enabled: activo,
  })
}

export function useApuntarExistencias() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: ({ productoId, accion, cantidad, usuarioId }: {
      productoId: number; accion: 'consumir' | 'reponer'; cantidad: number; usuarioId?: number
    }) => {
      const opciones = { params: { path: { id: productoId } }, body: { cantidad, usuarioId } }
      return pedir(accion === 'consumir'
        ? api.POST('/api/inventario/productos/{id}/consumir', opciones)
        : api.POST('/api/inventario/productos/{id}/reponer', opciones))
    },
    onSettled: invalidar,
  })
}

export function useDeshacerExistencias() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: (id: number) => pedir(api.POST('/api/inventario/movimientos/{id}/anular', { params: { path: { id } } })),
    onSettled: invalidar,
  })
}

export function useGuardarProducto() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: ({ id, ...body }: DatosProducto & { id?: number }) =>
      id
        ? pedir(api.PUT('/api/inventario/productos/{id}', { params: { path: { id } }, body }))
        : pedir(api.POST('/api/inventario/productos', { body })),
    onSettled: invalidar,
  })
}

export function useBorrarProducto() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: (id: number) => pedir(api.DELETE('/api/inventario/productos/{id}', { params: { path: { id } } })),
    onSettled: invalidar,
  })
}

export function useCompra() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: ({ id, ...body }: Esquemas['CompraRequest'] & { id: number }) =>
      pedir(api.POST('/api/inventario/productos/{id}/compra', { params: { path: { id } }, body })),
    onSettled: invalidar,
  })
}

export function useRecuento() {
  const invalidar = useInvalidar()
  return useMutation({
    mutationFn: ({ id, ...body }: Esquemas['RecuentoRequest'] & { id: number }) =>
      pedir(api.POST('/api/inventario/productos/{id}/recuento', { params: { path: { id } }, body })),
    onSettled: invalidar,
  })
}

/** «2 botellas», «1 rollo»: plural sencillo en castellano. */
export function unidades(n: number, unidad = 'unidad'): string {
  if (n === 1 || n === -1 || /^[a-z]{1,3}$/i.test(unidad)) return `${n} ${unidad}`
  const plural = /[aeiouáéó]$/i.test(unidad) ? `${unidad}s` : /z$/i.test(unidad) ? `${unidad.slice(0, -1)}ces` : `${unidad}es`
  return `${n} ${plural}`
}
