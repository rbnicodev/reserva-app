import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BellRing } from 'lucide-react'
import { Link } from 'react-router'
import { ErrorApi } from '../api/cliente'
import { activar, sincronizar, soporte } from '../lib/push'
import { DISPOSITIVO, useConfiguracionPush } from '../paginas/Notificaciones'
import { Aviso, Boton, Tarjeta } from './ui'

const DESCARTADA = 'aljawas.push.descartada'

/**
 * Tarjeta de Inicio para quien no tiene activadas las notificaciones en este dispositivo. El permiso no se pide solo:
 * iPhone y Firefox exigen una pulsación, y tras un «no» el navegador ya no deja volver a preguntar.
 */
export function InvitacionPush() {
  const queryClient = useQueryClient()
  const { data: configuracion } = useConfiguracionPush()
  const [descartada, setDescartada] = useState(() => localStorage.getItem(DESCARTADA) !== null)
  const admite = soporte()
  const ofrecer = Boolean(configuracion?.disponible) && !descartada && admite !== 'no'
  const estado = useQuery({ queryKey: DISPOSITIVO, queryFn: () => sincronizar(), enabled: ofrecer && admite === 'si', retry: false })
  const encender = useMutation({
    mutationFn: () => activar(configuracion!.clavePublica!),
    onSuccess: (p) => queryClient.setQueryData(DISPOSITIVO, p),
  })

  if (encender.data) {
    return <Aviso tipo="exito">Notificaciones activadas. En Cuenta puedes elegir cuáles recibes.</Aviso>
  }
  if (!ofrecer) return null
  if (admite === 'si') {
    if (Notification.permission === 'denied') {
      // Solo se explica a quien lo acaba de rechazar
      return encender.isSuccess ? <Aviso>No has dado permiso. Si cambias de idea, permítelas en los ajustes del móvil o del navegador.</Aviso> : null
    }
    if (estado.data !== null) return null // cargando, ya activadas o sin conexión
  }

  return (
    <Tarjeta className="animate-entrar space-y-4 p-5">
      <div className="flex gap-3.5">
        <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-azafran-200 text-azafran-700">
          <BellRing className="size-[22px]" aria-hidden />
        </span>
        <div>
          <h2 className="font-display text-[19px] font-semibold">Entérate al momento</h2>
          <p className="mt-0.5 text-[14px] leading-snug text-tinta-700">
            Recibe avisos de tus reservas, las mesas, tus pagos y el tablón en este dispositivo, aunque tengas la app cerrada.
          </p>
        </div>
      </div>
      {encender.error && (
        <Aviso>{encender.error instanceof ErrorApi ? encender.error.message : 'Este navegador no ha dejado activarlas. Inténtalo de nuevo.'}</Aviso>
      )}
      <div className="flex gap-2">
        {admite === 'instalar' ? (
          <Link to="/cuenta/notificaciones"
            className="inline-flex min-h-12 flex-1 items-center justify-center rounded-2xl bg-tinta-900 px-5 text-[15px] font-semibold tracking-tight text-papel-50 active:bg-tinta-800">
            Ver cómo activarlas
          </Link>
        ) : (
          <Boton className="flex-1" cargando={encender.isPending} onClick={() => encender.mutate()}>Activar</Boton>
        )}
        <Boton variante="fantasma" onClick={() => { localStorage.setItem(DESCARTADA, '1'); setDescartada(true) }}>Ahora no</Boton>
      </div>
    </Tarjeta>
  )
}
