import { Link, Navigate } from 'react-router'
import { CalendarCog, CheckCircle2, ChevronRight, Clock, Lock, UtensilsCrossed } from 'lucide-react'
import { useAuth } from '../../auth/AuthProvider'
import { P } from '../../auth/permisos'
import { Cabecera } from '../../componentes/Cabecera'
import { Aviso, Cargando, Tarjeta } from '../../componentes/ui'
import { euros } from '../../lib/dinero'
import { cuandoEs, deDia, diaSemanaCorto, hora, limiteCorto, mesCorto } from '../../lib/fechas'
import { useProximos, type Modo, type TurnoProximo } from './api'

export function Mesas() {
  const { tiene } = useAuth()
  const { data, isLoading, isError, refetch } = useProximos()
  const gestor = tiene(P.MESAS_GESTIONAR)

  if (!tiene(P.MESAS_LISTAR, P.MESAS_RESERVAR)) return <Navigate to="/" replace />

  // Agrupados por programa (fiestas), en el orden en que llegan (por fecha)
  const programas = new Map<string, TurnoProximo[]>()
  for (const t of data ?? []) {
    const clave = t.programaNombre ?? 'Turnos'
    programas.set(clave, [...(programas.get(clave) ?? []), t])
  }

  return (
    <>
      <Cabecera
        titulo="Mesas"
        accion={gestor && (
          <Link to="/mesas/programas" className="-mr-1 flex min-h-11 items-center gap-1.5 rounded-full bg-tinta-900/6 px-3.5 text-[14px] font-semibold active:bg-tinta-900/10">
            <CalendarCog className="size-4.5" aria-hidden /> Programas
          </Link>
        )}
      />
      <main className="mx-auto max-w-lg space-y-7 px-5 pb-8">
        {isLoading ? (
          <Cargando />
        ) : isError ? (
          <Aviso>
            No se han podido cargar los turnos.{' '}
            <button type="button" className="font-semibold underline" onClick={() => refetch()}>Reintentar</button>
          </Aviso>
        ) : programas.size === 0 ? (
          <Tarjeta className="p-6 text-center">
            <UtensilsCrossed className="mx-auto size-8 text-tinta-300" aria-hidden />
            <p className="mt-3 font-semibold">No hay turnos próximos</p>
            <p className="mt-1 text-[15px] text-tinta-500">
              {gestor ? 'Crea un programa para abrir las comidas de las próximas fiestas.' : 'Cuando el cuartelero abra las comidas de las fiestas, aparecerán aquí.'}
            </p>
            {gestor && <Link to="/mesas/programas" className="mt-4 inline-flex min-h-11 items-center font-semibold text-azafran-700">Ir a programas</Link>}
          </Tarjeta>
        ) : (
          [...programas].map(([programa, turnos]) => (
            <section key={programa}>
              <h2 className="mb-3 px-1 font-sans text-[12px] font-bold tracking-[0.14em] text-tinta-500 uppercase">{programa}</h2>
              <ul className="space-y-3">
                {turnos.map((t, i) => (
                  <li key={t.id} className="animate-entrar" style={{ animationDelay: `${i * 30}ms` }}>
                    <TarjetaTurno turno={t} />
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </main>
    </>
  )
}

function TarjetaTurno({ turno: t }: { turno: TurnoProximo }) {
  const fecha = t.fecha!
  const reservado = t.miReservaId != null
  const sinMenu = !t.platos
  const lleno = t.adultosAforo! > 0 && t.adultosOcupados! >= t.adultosAforo!
  const relativo = cuandoEs(fecha)

  return (
    <Link
      to={`/mesas/turno/${t.id}`}
      className={`flex items-stretch gap-3.5 rounded-3xl p-3 pr-4 shadow-tarjeta transition-transform active:scale-[0.99]
        ${reservado ? 'bg-tinta-900 text-papel-100' : 'bg-papel-50'}`}
    >
      <span
        className={`grid w-14 shrink-0 place-items-center content-center rounded-2xl py-2
          ${reservado ? 'bg-azafran-400 text-tinta-900' : 'bg-papel-200 text-tinta-800'}`}
      >
        <span className="text-[11px] font-bold uppercase">{diaSemanaCorto(fecha)}</span>
        <span className="font-display text-[24px] leading-none font-semibold">{deDia(fecha).getDate()}</span>
        <span className="text-[11px] font-bold uppercase">{mesCorto(fecha)}</span>
      </span>

      <span className="min-w-0 flex-1 py-0.5">
        <span className="flex items-baseline gap-2">
          <span className="truncate font-display text-[19px] font-semibold">{t.nombre}</span>
          <span className={`shrink-0 text-[14px] ${reservado ? 'text-papel-100/70' : 'text-tinta-500'}`}>{hora(t.horaInicio)}</span>
        </span>
        <span className={`mt-0.5 block text-[14px] ${reservado ? 'text-papel-100/70' : 'text-tinta-500'}`}>
          {sinMenu ? 'Menú por confirmar' : `Menú ${euros(t.precioAdulto)}${t.precioNino ? ` · niños ${euros(t.precioNino)}` : ''}`}
          {relativo && ` · ${relativo}`}
        </span>
        <Aforo ocupados={t.adultosOcupados!} aforo={t.adultosAforo!} oscuro={reservado} />
        <EstadoPlazo modo={t.modo as Modo} reservado={reservado} lleno={lleno} turno={t} />
      </span>
      <ChevronRight className={`size-5 self-center ${reservado ? 'text-papel-100/50' : 'text-tinta-300'}`} aria-hidden />
    </Link>
  )
}

export function Aforo({ ocupados, aforo, oscuro }: { ocupados: number; aforo: number; oscuro?: boolean }) {
  if (!aforo) return null
  const pct = Math.min(100, Math.round((ocupados / aforo) * 100))
  const casiLleno = pct >= 85
  return (
    <span className="mt-2 flex items-center gap-2">
      <span className={`h-1.5 flex-1 overflow-hidden rounded-full ${oscuro ? 'bg-papel-100/15' : 'bg-tinta-900/8'}`}>
        <span
          className={`block h-full rounded-full ${casiLleno ? 'bg-alhena-500' : oscuro ? 'bg-azafran-400' : 'bg-tinta-700'}`}
          style={{ width: `${pct}%` }}
        />
      </span>
      <span className={`text-[12px] font-semibold tabular-nums ${oscuro ? 'text-papel-100/70' : 'text-tinta-500'}`}>
        {ocupados}/{aforo}
      </span>
    </span>
  )
}

function EstadoPlazo({ modo, reservado, lleno, turno }: { modo: Modo; reservado: boolean; lleno: boolean; turno: TurnoProximo }) {
  const base = 'mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-bold'
  if (reservado) {
    return (
      <span className={`${base} bg-azafran-400/20 text-azafran-300`}>
        <CheckCircle2 className="size-3.5" aria-hidden /> Tienes reserva
        {modo !== 'CERRADA' && ` · cambios hasta ${limiteCorto(modo === 'LIBRE' ? turno.limiteBorrado! : turno.limiteEdicion!)}`}
      </span>
    )
  }
  if (modo === 'CERRADA') {
    return <span className={`${base} bg-tinta-900/6 text-tinta-500`}><Lock className="size-3.5" aria-hidden /> Reservas cerradas</span>
  }
  if (lleno) {
    return <span className={`${base} bg-alhena-50 text-alhena-600`}>Completo</span>
  }
  return (
    <span className={`${base} bg-oliva-50 text-oliva-600`}>
      <Clock className="size-3.5" aria-hidden /> Reserva hasta {limiteCorto(turno.limiteEdicion!)}
    </span>
  )
}
