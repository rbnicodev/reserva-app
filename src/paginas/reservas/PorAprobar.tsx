import { useState } from 'react'
import { Check, X } from 'lucide-react'
import { useAuth } from '../../auth/AuthProvider'
import { P } from '../../auth/permisos'
import { ErrorApi } from '../../api/cliente'
import { Aviso, Boton, Tarjeta } from '../../componentes/ui'
import { cuandoEs, deDia, diaSemanaCorto, fechaLarga, mesCorto } from '../../lib/fechas'
import { useAprobar, usePendientesDeAprobar, useRechazar, type ReservaDia } from './api'

/**
 * Aviso para quien aprueba reservas: las pendientes, cada una con Aprobar y Rechazar (con motivo).
 * No pinta nada si no hay ninguna o no se tiene el permiso.
 */
export function PorAprobar() {
  const { tiene } = useAuth()
  const puede = tiene(P.RESERVAS_APROBAR)
  const { data } = usePendientesDeAprobar(puede)
  const [hecho, setHecho] = useState<string>()
  if (!puede || (!data?.length && !hecho)) return null

  return (
    <section className="animate-entrar" aria-label="Reservas por aprobar">
      <h2 className="mb-2 flex items-center gap-2 px-1 font-sans text-[12px] font-bold tracking-[0.14em] text-tinta-500 uppercase">
        Reservas por aprobar
        {!!data?.length && (
          <span className="grid h-5 min-w-5 place-items-center rounded-full bg-alhena-600 px-1.5 text-[11px] text-papel-50">
            {data.length}
          </span>
        )}
      </h2>
      {hecho && <div className="mb-2"><Aviso tipo="exito">{hecho}</Aviso></div>}
      {!!data?.length && (
        <Tarjeta className="divide-y divide-tinta-900/6 overflow-hidden">
          {data.map((r) => <Pendiente key={r.id} r={r} alDecidir={setHecho} />)}
        </Tarjeta>
      )}
    </section>
  )
}

function Pendiente({ r, alDecidir }: { r: ReservaDia; alDecidir: (texto: string) => void }) {
  return (
    <div className="space-y-3 p-4">
      <div className="flex items-center gap-3.5">
        <span className="grid w-12 shrink-0 place-items-center rounded-2xl bg-azafran-200 py-1.5 text-tinta-900">
          <span className="text-[10px] font-bold uppercase">{diaSemanaCorto(r.fechaReserva)}</span>
          <span className="font-display text-[20px] leading-none font-semibold">{deDia(r.fechaReserva).getDate()}</span>
          <span className="text-[10px] font-bold uppercase">{mesCorto(r.fechaReserva)}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{r.usuarioNombre}</span>
          <span className="block truncate text-[14px] text-tinta-500">
            {r.descripcion || fechaLarga(r.fechaReserva)}
            {cuandoEs(r.fechaReserva) && ` · ${cuandoEs(r.fechaReserva)}`}
          </span>
        </span>
      </div>
      <AprobarORechazar reserva={r} alDecidir={alDecidir} />
    </div>
  )
}

/** Botones Aprobar / Rechazar de una reserva pendiente; rechazar pide el motivo, que le llega al socio. */
export function AprobarORechazar({ reserva, alDecidir }: { reserva: ReservaDia; alDecidir: (texto: string) => void }) {
  const aprobar = useAprobar()
  const rechazar = useRechazar()
  const [rechazando, setRechazando] = useState(false)
  const [motivo, setMotivo] = useState('')
  const error = aprobar.error ?? rechazar.error
  const nombre = reserva.usuarioNombre?.split(' ')[0] ?? 'el socio'

  return (
    <div className="space-y-3">
      {error && <Aviso>{error instanceof ErrorApi ? error.message : 'Algo ha ido mal.'}</Aviso>}
      {rechazando ? (
        <div className="space-y-3 rounded-2xl bg-alhena-50 p-3">
          <label className="block text-[13px] font-semibold text-alhena-600" htmlFor={`motivo-${reserva.id}`}>
            ¿Por qué no se aprueba? Se lo enviamos a {nombre}
          </label>
          <textarea
            id={`motivo-${reserva.id}`}
            value={motivo}
            onChange={(e) => setMotivo(e.target.value)}
            rows={2}
            maxLength={300}
            className="w-full rounded-xl border border-tinta-900/10 bg-papel-50 px-3 py-2 text-[15px] focus:border-azafran-500 focus:outline-none"
            placeholder="Ej.: ese día hay reunión de la junta"
          />
          <div className="grid grid-cols-2 gap-3">
            <Boton variante="secundario" onClick={() => { setRechazando(false); setMotivo('') }}>Volver</Boton>
            <Boton
              variante="peligro"
              disabled={!motivo.trim()}
              cargando={rechazar.isPending}
              onClick={() => rechazar.mutate({ id: reserva.id!, motivo: motivo.trim() },
                { onSuccess: () => alDecidir(`Rechazada la reserva de ${nombre}. El día queda libre.`) })}
            >
              Rechazar
            </Boton>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <Boton variante="secundario" icono={<X className="size-4" aria-hidden />} onClick={() => setRechazando(true)}>
            Rechazar
          </Boton>
          <Boton
            icono={<Check className="size-4" aria-hidden />}
            cargando={aprobar.isPending}
            onClick={() => aprobar.mutate(reserva.id!, { onSuccess: () => alDecidir(`Aprobada la reserva de ${nombre}.`) })}
          >
            Aprobar
          </Boton>
        </div>
      )}
    </div>
  )
}
