import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, pedir, pedirPagina, type Esquemas } from '../../api/cliente'
import { CLAVE_AVISO } from '../../componentes/AvisoGeneral'

export type UsoLocal = Esquemas['UsoLocal']
export type Local = Esquemas['LocalResponseDto']
export type DatosLocal = Esquemas['DatosLocalDto']
export type Ajuste = Esquemas['AjusteDto']
export type ParametroComun = Esquemas['ParametroComunDto']
export type Mensaje = Esquemas['MensajeGeneralDto']
export type Cambio = Esquemas['CambioPlataforma']

const CLAVE = 'plataforma'
const POR_PAGINA = 30

/** Tras cualquier cambio se refresca todo lo del god: el registro lo recoge y son pocas consultas. */
function useRefrescar() {
  const qc = useQueryClient()
  return () => qc.invalidateQueries({ queryKey: [CLAVE] })
}

export function useResumen() {
  return useQuery({ queryKey: [CLAVE, 'resumen'], queryFn: () => pedir(api.GET('/api/plataforma/resumen')) })
}

export function useProbarCorreo() {
  return useMutation({ mutationFn: () => pedir(api.POST('/api/plataforma/correo-prueba')) })
}

// ---------- Locales ----------

export function useLocal(id: number) {
  return useQuery({
    queryKey: [CLAVE, 'local', id],
    queryFn: () => pedir(api.GET('/api/locales/{id}', { params: { path: { id } } })),
  })
}

export function useCrearLocal() {
  const refrescar = useRefrescar()
  return useMutation({
    // El mensaje avisa si el local se creó pero no salió el email a su administrador
    mutationFn: async (datos: Esquemas['CreateLocalDto']) => {
      const llamada = api.POST('/api/locales', { body: datos })
      const local = await pedir(llamada)
      return { local, mensaje: (await llamada).data?.message ?? '' }
    },
    onSuccess: refrescar,
  })
}

export function useEditarLocal(id: number) {
  const refrescar = useRefrescar()
  return useMutation({
    mutationFn: (datos: DatosLocal) => pedir(api.PUT('/api/locales/{id}', { params: { path: { id } }, body: datos })),
    onSuccess: refrescar,
  })
}

export function useActivarLocal(id: number) {
  const refrescar = useRefrescar()
  return useMutation({
    mutationFn: async (activo: boolean) => {
      const params = { path: { id } }
      if (activo) await pedir(api.POST('/api/locales/{id}/reactivar', { params }))
      else await pedir(api.DELETE('/api/locales/{id}', { params }))
    },
    onSuccess: refrescar,
  })
}

export function useAdministradores(id: number) {
  return useQuery({
    queryKey: [CLAVE, 'administradores', id],
    queryFn: () => pedir(api.GET('/api/locales/{id}/administrador', { params: { path: { id } } })),
  })
}

export function useNombrarAdministrador(id: number) {
  const refrescar = useRefrescar()
  return useMutation({
    mutationFn: (datos: Esquemas['AdministradorDto']) =>
      pedir(api.PUT('/api/locales/{id}/administrador', { params: { path: { id } }, body: datos })),
    // También si falla el email: la persona ya queda nombrada, pendiente de entrar
    onSettled: refrescar,
  })
}

export function useNormasLocal(id: number) {
  return useQuery({
    queryKey: [CLAVE, 'normas', id],
    queryFn: () => pedir(api.GET('/api/parametros', { params: { query: { localId: id } } })),
  })
}

export function useGuardarNormasLocal(id: number) {
  const refrescar = useRefrescar()
  return useMutation({
    mutationFn: async (cambios: Record<string, string>) => {
      for (const [clave, valor] of Object.entries(cambios)) {
        await pedir(api.PUT('/api/parametros/{clave}', { params: { path: { clave }, query: { localId: id } }, body: { valor } }))
      }
    },
    onSettled: refrescar,
  })
}

// ---------- Configuración común ----------

export function useValoresComunes() {
  return useQuery({ queryKey: [CLAVE, 'parametros'], queryFn: () => pedir(api.GET('/api/plataforma/parametros')) })
}

/** La cuota la decide cada local: el backend no deja cambiarla en todos a la vez. */
export const esCuota = (clave: string) => clave.startsWith('tesoreria.cuota')

export function useGuardarValoresComunes() {
  const refrescar = useRefrescar()
  return useMutation({
    mutationFn: async ({ cambios, enTodos }: { cambios: Record<string, string>; enTodos: boolean }) => {
      for (const [clave, valor] of Object.entries(cambios)) {
        await pedir(api.PUT('/api/plataforma/parametros/{clave}', {
          params: { path: { clave } }, body: { valor, aplicarATodos: enTodos && !esCuota(clave) },
        }))
      }
    },
    onSettled: refrescar,
  })
}

export function useAjustes() {
  return useQuery({ queryKey: [CLAVE, 'ajustes'], queryFn: () => pedir(api.GET('/api/plataforma/ajustes')) })
}

export function useGuardarAjustes() {
  const refrescar = useRefrescar()
  return useMutation({
    mutationFn: async (cambios: { ajuste: Ajuste; valor: string }[]) => {
      for (const { ajuste, valor } of cambios) {
        const params = { path: { clave: ajuste.clave! } }
        // Volver al valor de fábrica es quitar el cambio, no guardar el mismo número
        if (valor === ajuste.valorDeFabrica) await pedir(api.DELETE('/api/plataforma/ajustes/{clave}', { params }))
        else await pedir(api.PUT('/api/plataforma/ajustes/{clave}', { params, body: { valor } }))
      }
    },
    onSettled: refrescar,
  })
}

// ---------- Mensaje para todos ----------

export function useMensaje() {
  return useQuery({ queryKey: [CLAVE, 'mensaje'], queryFn: () => pedir(api.GET('/api/plataforma/aviso/programacion')) })
}

export function usePublicarMensaje() {
  const refrescar = useRefrescar()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (datos: Esquemas['PublicarMensajeDto']) => pedir(api.PUT('/api/plataforma/aviso', { body: datos })),
    onSuccess: () => Promise.all([refrescar(), qc.invalidateQueries({ queryKey: CLAVE_AVISO })]),
  })
}

export function useQuitarMensaje() {
  const refrescar = useRefrescar()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => pedir(api.DELETE('/api/plataforma/aviso')),
    onSuccess: () => Promise.all([refrescar(), qc.invalidateQueries({ queryKey: CLAVE_AVISO })]),
  })
}

// ---------- Registro ----------

export function useRegistro() {
  return useInfiniteQuery({
    queryKey: [CLAVE, 'registro'],
    initialPageParam: 1,
    queryFn: ({ pageParam }) =>
      pedirPagina(api.GET('/api/plataforma/auditoria', { params: { query: { page: pageParam, pageSize: POR_PAGINA } } })),
    getNextPageParam: (ultima, todas) => (ultima.hayMas ? todas.length + 1 : undefined),
    select: (d) => d.pages.flatMap((p) => p.datos ?? []),
  })
}
