import type { ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BellOff, BellRing, Send, Share, SquarePlus } from 'lucide-react'
import { Navigate } from 'react-router'
import { useAuth } from '../auth/AuthProvider'
import { api, ErrorApi, pedir } from '../api/cliente'
import { Aviso, Boton, Cargando, Interruptor, Tarjeta } from '../componentes/ui'
import { Cabecera } from '../componentes/Cabecera'
import { activar, desactivar, probar, sincronizar, soporte, type PreferenciaPush, type TipoPush } from '../lib/push'

export const DISPOSITIVO = ['notificaciones', 'dispositivo'] as const

const TEXTOS: Record<TipoPush, { titulo: string; ayuda: string }> = {
  RESERVAS: { titulo: 'Mis reservas', ayuda: 'Cuando se aprueba, se rechaza o te cancelan un día, y el recordatorio de limpieza.' },
  MESAS: { titulo: 'Mesas', ayuda: 'Cuando se acaba el plazo para apuntarte y si cambia un turno en el que tienes mesa.' },
  PAGOS: { titulo: 'Mis pagos', ayuda: 'Cuando se aprueba o se rechaza un gasto tuyo, y lo que debes cada mes.' },
  TABLON: { titulo: 'Tablón', ayuda: 'Cuando se publica algo nuevo.' },
  RESERVAS_POR_APROBAR: { titulo: 'Reservas por aprobar', ayuda: 'Cuando un socio pide un día.' },
  PAGOS_POR_REVISAR: {
    titulo: 'Pagos y gastos por revisar',
    ayuda: 'Cuando un socio comunica un gasto y el día que toca pagar un gasto fijo del local.',
  },
}

/** Si el servidor ofrece notificaciones (la demo no) y la clave para activarlas. */
export function useConfiguracionPush() {
  const { yo } = useAuth()
  return useQuery({
    queryKey: ['notificaciones', 'configuracion'],
    queryFn: () => pedir(api.GET('/api/notificaciones')),
    enabled: Boolean(yo) && !yo?.es_god,
    staleTime: Infinity,
    retry: false,
  })
}

export function Notificaciones() {
  const { yo } = useAuth()
  const configuracion = useConfiguracionPush()
  if (yo?.es_god) return <Navigate to="/cuenta" replace />
  return (
    <>
      <Cabecera titulo="Notificaciones" volver />
      <main className="mx-auto max-w-lg space-y-4 px-5 pb-10">
        {configuracion.isPending ? <Cargando /> : !configuracion.data?.disponible ? (
          <Aviso>Ahora mismo no se pueden activar las notificaciones. Inténtalo más tarde.</Aviso>
        ) : soporte() === 'instalar' ? <InstalarEnIphone /> : soporte() === 'no' ? (
          <Explicacion titulo="Este navegador no las admite">
            Abre la app con Chrome, Edge, Firefox o Safari actualizados. En iPhone hace falta iOS 16.4 o posterior.
          </Explicacion>
        ) : <Dispositivo clave={configuracion.data.clavePublica!} />}
      </main>
    </>
  )
}

function Dispositivo({ clave }: { clave: string }) {
  const queryClient = useQueryClient()
  const estado = useQuery({ queryKey: DISPOSITIVO, queryFn: () => sincronizar(), staleTime: 0, retry: false })
  const guardar = (p: PreferenciaPush[] | null) => queryClient.setQueryData(DISPOSITIVO, p)
  const encender = useMutation({ mutationFn: () => activar(clave), onSuccess: guardar })
  const apagar = useMutation({ mutationFn: desactivar, onSuccess: () => guardar(null) })
  const prueba = useMutation({ mutationFn: probar })
  const cambiar = useMutation({
    mutationFn: (p: PreferenciaPush[]) => sincronizar(p.filter((x) => !x.activa).map((x) => x.tipo!)),
    onMutate: guardar,
    onSuccess: guardar,
    onError: () => void estado.refetch(),
  })

  if (estado.isPending) return <Cargando />
  const fallo = encender.error ?? apagar.error ?? cambiar.error ?? prueba.error ?? estado.error
  const error = fallo && (
    <Aviso>{fallo instanceof ErrorApi ? fallo.message : 'Este navegador no ha dejado activarlas. Inténtalo de nuevo.'}</Aviso>
  )

  if (!estado.data) {
    if (Notification.permission === 'denied') {
      return (
        <Explicacion titulo="Están bloqueadas en este dispositivo">
          Se rechazó el permiso y la app no puede volver a pedirlo. Permite las notificaciones de Aljawas en los ajustes
          del móvil o del navegador y vuelve a esta pantalla.
        </Explicacion>
      )
    }
    return (
      <>
        {error}
        <Explicacion titulo="Entérate al momento" icono={<BellRing className="size-6" aria-hidden />}>
          Te avisamos en este dispositivo de tus reservas, las mesas, tus pagos y el tablón, aunque tengas la app cerrada. Los emails te
          seguirán llegando igual.
        </Explicacion>
        <Boton bloque cargando={encender.isPending} icono={<BellRing className="size-5" aria-hidden />} onClick={() => encender.mutate()}>
          Activar en este dispositivo
        </Boton>
      </>
    )
  }

  const preferencias = estado.data
  return (
    <>
      {error}
      {prueba.isSuccess && <Aviso tipo="exito">Enviada. Debería llegarte en unos segundos.</Aviso>}
      <Tarjeta className="divide-y divide-tinta-900/6 overflow-hidden">
        {preferencias.map((p) => (
          <Interruptor key={p.tipo} titulo={TEXTOS[p.tipo!]?.titulo ?? p.tipo!} ayuda={TEXTOS[p.tipo!]?.ayuda} activo={Boolean(p.activa)}
            disabled={cambiar.isPending}
            alCambiar={(activa) => cambiar.mutate(preferencias.map((x) => (x.tipo === p.tipo ? { ...x, activa } : x)))} />
        ))}
      </Tarjeta>
      <p className="px-1 text-[13px] leading-snug text-tinta-500">
        Solo cambia lo que recibes en este dispositivo. Al cerrar sesión se desactivan.
      </p>
      <Boton variante="secundario" bloque cargando={prueba.isPending} icono={<Send className="size-5" aria-hidden />}
        onClick={() => prueba.mutate()}>
        Enviarme una de prueba
      </Boton>
      <Boton variante="fantasma" bloque cargando={apagar.isPending} icono={<BellOff className="size-5" aria-hidden />}
        onClick={() => { prueba.reset(); apagar.mutate() }}>
        Desactivar en este dispositivo
      </Boton>
    </>
  )
}

function Explicacion({ titulo, icono, children }: { titulo: string; icono?: ReactNode; children: ReactNode }) {
  return (
    <Tarjeta className="space-y-2 p-5">
      {icono && <span className="mb-3 grid size-12 place-items-center rounded-2xl bg-azafran-200 text-azafran-700">{icono}</span>}
      <h2 className="font-display text-xl font-semibold">{titulo}</h2>
      <p className="text-[15px] leading-relaxed text-tinta-700">{children}</p>
    </Tarjeta>
  )
}

function InstalarEnIphone() {
  const pasos: [ReactNode, ReactNode][] = [
    [<Share key="i" className="size-5" aria-hidden />, <>Abre esta página en Safari y pulsa <b>Compartir</b>.</>],
    [<SquarePlus key="i" className="size-5" aria-hidden />, <>Elige <b>Añadir a pantalla de inicio</b>.</>],
    [<BellRing key="i" className="size-5" aria-hidden />, <>Abre Aljawas desde el icono nuevo, entra y vuelve a <b>Cuenta → Notificaciones</b>.</>],
  ]
  return (
    <Tarjeta className="space-y-4 p-5">
      <h2 className="font-display text-xl font-semibold">Primero, añade la app a tu iPhone</h2>
      <p className="text-[15px] leading-relaxed text-tinta-700">
        En iPhone y iPad las notificaciones solo funcionan con la app en la pantalla de inicio (iOS 16.4 o posterior).
      </p>
      <ol className="space-y-3">
        {pasos.map(([icono, texto], i) => (
          <li key={i} className="flex items-center gap-3.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-papel-200 text-tinta-800">{icono}</span>
            <span className="text-[15px] leading-snug">{texto}</span>
          </li>
        ))}
      </ol>
    </Tarjeta>
  )
}
