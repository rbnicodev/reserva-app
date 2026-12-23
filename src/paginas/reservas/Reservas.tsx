import { useMemo, useRef, useState } from 'react'
import { Navigate } from 'react-router'
import { CalendarCheck2, CalendarPlus, ChevronLeft, ChevronRight, Sparkles, Trash2, UsersRound } from 'lucide-react'
import { useAuth } from '../../auth/AuthProvider'
import { P } from '../../auth/permisos'
import { api, ErrorApi, pedir } from '../../api/cliente'
import { EnvioAviso } from '../../componentes/EnvioAviso'
import { Cabecera } from '../../componentes/Cabecera'
import { Hoja } from '../../componentes/Hoja'
import { Patron } from '../../componentes/marca'
import { Aviso, Boton, Cargando, Tarjeta } from '../../componentes/ui'
import {
  celdasDelMes, cuandoEs, deDia, diaSemanaCorto, fechaLarga, hoy, inicioDeMes, mesCorto, nombreMes, type Dia,
} from '../../lib/fechas'
import {
  useCancelar, useDiasComunes, useMarcarComun, useMisProximas, useQuitarComun, useReservar, useReservasDelMes,
  type DiaComun, type ReservaDia,
} from './api'
import { AprobarORechazar, PorAprobar } from './PorAprobar'

const DIAS_SEMANA = ['L', 'M', 'X', 'J', 'V', 'S', 'D']

export function Reservas() {
  const { yo, tiene } = useAuth()
  const [mes, setMes] = useState(() => inicioDeMes(hoy()))
  const [seleccionado, setSeleccionado] = useState<Dia>()
  const [notificacion, setNotificacion] = useState<string>()

  if (!tiene(P.RESERVAS_LISTAR, P.RESERVAS_CREAR)) return <Navigate to="/" replace />

  function notificar(texto: string) {
    setNotificacion(texto)
    window.setTimeout(() => setNotificacion((t) => (t === texto ? undefined : t)), 2800)
  }

  return (
    <>
      <Cabecera titulo="Reservas" />
      <main className="mx-auto max-w-lg space-y-6 px-5 pb-8">
        <PorAprobar />
        <Calendario mes={mes} setMes={setMes} miId={yo?.usuario_id} alElegir={setSeleccionado} />
        <MisProximas alElegir={(d) => { setMes(inicioDeMes(d)); setSeleccionado(d) }} />
        <ReservasDelMes mes={mes} miId={yo?.usuario_id} alElegir={setSeleccionado} />
        {tiene(P.RESERVAS_EDITAR) && (
          <EnvioAviso
            icono={<Sparkles className="size-5" aria-hidden />}
            titulo="Recordatorio de limpieza"
            descripcion="Email a quien tuvo el local estos últimos 7 días y aún no lo recibió: dejarlo limpio, recogido y con las existencias repuestas. También sale solo, según las normas."
            pregunta="¿Enviar ya el recordatorio a quien tuvo el local estos días?"
            enviar={() => pedir(api.POST('/api/reservations/day/recordatorio-limpieza'))}
          />
        )}
      </main>

      <HojaDia
        dia={seleccionado}
        mes={mes}
        alCerrar={() => setSeleccionado(undefined)}
        alTerminar={(texto) => {
          setSeleccionado(undefined)
          notificar(texto)
        }}
      />

      {notificacion && (
        <div
          role="status"
          className="fixed inset-x-5 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-sm
            color-fijo animate-entrar items-center gap-3 rounded-2xl bg-tinta-900 px-4 py-3.5 text-[15px] font-semibold text-papel-50 shadow-flotante"
        >
          <CalendarCheck2 className="size-5 shrink-0 text-azafran-300" aria-hidden />
          {notificacion}
        </div>
      )}
    </>
  )
}

function Calendario({ mes, setMes, miId, alElegir }: {
  mes: Dia
  setMes: (m: Dia) => void
  miId?: number
  alElegir: (d: Dia) => void
}) {
  const { data: reservas, isLoading, isError, refetch } = useReservasDelMes(mes)
  const { data: comunes } = useDiasComunes(mes)
  const porDia = useMemo(() => new Map((reservas ?? []).map((r) => [r.fechaReserva, r])), [reservas])
  const comunPorDia = useMemo(() => new Map((comunes ?? []).map((c) => [c.fecha, c])), [comunes])
  const hoyDia = hoy()
  const mesActual = inicioDeMes(hoyDia)
  const toque = useRef<number | null>(null)

  // Deslizar a izquierda o derecha cambia de mes
  function finToque(x: number) {
    if (toque.current === null) return
    const dx = x - toque.current
    toque.current = null
    if (Math.abs(dx) < 50) return
    if (dx < 0) setMes(inicioDeMes(mes, 1))
    else if (mes > mesActual) setMes(inicioDeMes(mes, -1))
  }

  return (
    <Tarjeta className="overflow-hidden">
      <div className="relative isolate flex items-center justify-between overflow-hidden bg-tinta-900 px-2 py-2 text-papel-100">
        <Patron className="text-azafran-300 opacity-[0.08]" tamano={40} />
        <button
          type="button"
          aria-label="Mes anterior"
          disabled={mes <= mesActual}
          onClick={() => setMes(inicioDeMes(mes, -1))}
          className="grid size-11 place-items-center rounded-full active:bg-papel-100/10 disabled:opacity-25"
        >
          <ChevronLeft className="size-5" aria-hidden />
        </button>
        <h2 aria-live="polite" className="text-[19px] font-semibold">{nombreMes(mes)}</h2>
        <button
          type="button"
          aria-label="Mes siguiente"
          onClick={() => setMes(inicioDeMes(mes, 1))}
          className="grid size-11 place-items-center rounded-full active:bg-papel-100/10"
        >
          <ChevronRight className="size-5" aria-hidden />
        </button>
      </div>

      <div
        className="px-3 pt-3 pb-4"
        onTouchStart={(e) => (toque.current = e.touches[0].clientX)}
        onTouchEnd={(e) => finToque(e.changedTouches[0].clientX)}
      >
        <div aria-hidden className="mb-1 grid grid-cols-7 text-center text-[12px] font-bold text-tinta-400">
          {DIAS_SEMANA.map((d) => <span key={d} className="py-1">{d}</span>)}
        </div>
        {isError ? (
          <div className="p-3">
            <Aviso>
              No se han podido cargar las reservas.{' '}
              <button type="button" className="font-semibold underline" onClick={() => refetch()}>Reintentar</button>
            </Aviso>
          </div>
        ) : (
          <div role="grid" aria-busy={isLoading} className={`grid grid-cols-7 gap-1 transition-opacity ${isLoading ? 'opacity-40' : ''}`}>
            {celdasDelMes(mes).map((dia, i) =>
              dia === null ? (
                <span key={`h${i}`} />
              ) : (
                <CeldaDia key={dia} dia={dia} reserva={porDia.get(dia)} comun={comunPorDia.get(dia)} miId={miId} hoyDia={hoyDia} alElegir={alElegir} />
              ),
            )}
          </div>
        )}
        <Leyenda />
      </div>
    </Tarjeta>
  )
}

function CeldaDia({ dia, reserva, comun, miId, hoyDia, alElegir }: {
  dia: Dia
  reserva?: ReservaDia
  comun?: DiaComun
  miId?: number
  hoyDia: Dia
  alElegir: (d: Dia) => void
}) {
  const pasado = dia < hoyDia
  const mia = reserva && reserva.usuarioId === miId
  const ocupado = reserva && !mia
  const pendiente = reserva && !reserva.confirmada && !pasado
  const numero = deDia(dia).getDate()
  const etiqueta = `${fechaLarga(dia)}${
    comun ? `, día común: ${comun.titulo}`
      : mia ? ', reservado por ti'
      : ocupado ? `, reservado por ${reserva.usuarioNombre}`
      : pasado ? '' : ', libre'}${pendiente ? ', pendiente de aprobar' : ''}`

  return (
    <button
      type="button"
      role="gridcell"
      aria-label={etiqueta}
      disabled={pasado && !reserva && !comun}
      onClick={() => alElegir(dia)}
      className={`relative grid aspect-square place-items-center rounded-2xl text-[16px] font-semibold transition-transform active:scale-90
        ${mia ? 'bg-azafran-400 text-tinta-900 shadow-[0_4px_10px_-4px_rgb(183_124_18/0.7)]' : ''}
        ${ocupado ? 'color-fijo bg-ocupado text-papel-100' : ''}
        ${comun ? 'bg-oliva-600 text-papel-50' : ''}
        ${!reserva && !comun && !pasado ? 'text-tinta-900 active:bg-tinta-900/5' : ''}
        ${pasado ? (reserva || comun ? 'opacity-55' : 'opacity-35') : ''}
        ${dia === hoyDia ? 'ring-2 ring-azafran-500 ring-inset' : ''}
        ${pendiente ? 'outline-2 outline-offset-2 outline-dashed outline-azafran-500' : ''}`}
    >
      {numero}
      {comun && <UsersRound aria-hidden className="absolute bottom-1.5 size-2.5 text-papel-50/80" />}
      {ocupado && (
        <span aria-hidden className="absolute bottom-1.5 max-w-[80%] truncate text-[9px] leading-none font-bold text-azafran-300">
          {iniciales(reserva.usuarioNombre)}
        </span>
      )}
    </button>
  )
}

function Leyenda() {
  const elementos = [
    { clase: 'bg-azafran-400', texto: 'Tuyo' },
    { clase: 'bg-ocupado', texto: 'Ocupado' },
    { clase: 'bg-oliva-600', texto: 'Común' },
    { clase: 'outline-2 outline-dashed outline-azafran-500', texto: 'Sin aprobar' },
    { clase: 'bg-papel-50 ring-1 ring-inset ring-tinta-900/20', texto: 'Libre' },
  ]
  return (
    <ul className="mt-4 flex flex-wrap justify-center gap-x-4 gap-y-2 text-[13px] text-tinta-600">
      {elementos.map((e) => (
        <li key={e.texto} className="flex items-center gap-1.5">
          <span aria-hidden className={`size-3.5 rounded-md ${e.clase}`} />
          {e.texto}
        </li>
      ))}
    </ul>
  )
}

/**
 * Todas las reservas del mes con el nombre de quien tiene el local, pasadas incluidas:
 * en un local entre amigos interesa saber quién estará y quién lo usó cada día.
 */
function ReservasDelMes({ mes, miId, alElegir }: { mes: Dia; miId?: number; alElegir: (d: Dia) => void }) {
  const { data: reservas } = useReservasDelMes(mes)
  const { data: comunes } = useDiasComunes(mes)
  const hoyDia = hoy()
  if (!reservas || !comunes) return null
  const data: ({ tipo: 'reserva'; fecha: Dia; r: ReservaDia } | { tipo: 'comun'; fecha: Dia; c: DiaComun })[] = [
    ...reservas.map((r) => ({ tipo: 'reserva' as const, fecha: r.fechaReserva, r })),
    ...comunes.map((c) => ({ tipo: 'comun' as const, fecha: c.fecha, c })),
  ].sort((a, b) => a.fecha.localeCompare(b.fecha))

  return (
    <section>
      <h2 className="mb-3 px-1 font-sans text-[12px] font-bold tracking-[0.14em] text-tinta-500 uppercase">
        Quién tiene el local · {nombreMes(mes).split(' ')[0]}
      </h2>
      {data.length === 0 ? (
        <p className="px-1 text-[15px] text-tinta-500">Nadie ha reservado este mes.</p>
      ) : (
        <Tarjeta className="divide-y divide-tinta-900/6 overflow-hidden">
          {data.map((e) => {
            const pasado = e.fecha < hoyDia
            if (e.tipo === 'comun') {
              return (
                <button
                  key={`c${e.c.id}`}
                  type="button"
                  onClick={() => alElegir(e.fecha)}
                  className="flex min-h-16 w-full items-center gap-3.5 bg-oliva-50/60 px-4 py-3 text-left active:bg-oliva-50"
                >
                  <span className={`w-10 shrink-0 text-center ${pasado ? 'text-tinta-400' : 'text-tinta-900'}`}>
                    <span className="block text-[11px] font-bold uppercase">{diaSemanaCorto(e.fecha)}</span>
                    <span className="block font-display text-[22px] leading-none font-semibold">{deDia(e.fecha).getDate()}</span>
                  </span>
                  <span className={`grid size-10 shrink-0 place-items-center rounded-xl bg-oliva-600 text-papel-50 ${pasado ? 'opacity-50' : ''}`}>
                    <UsersRound className="size-5" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate font-semibold ${pasado ? 'text-tinta-500' : ''}`}>{e.c.titulo}</span>
                    <span className="block truncate text-[14px] text-oliva-600">Día común · todo el local</span>
                  </span>
                  {pasado && <span className="shrink-0 text-[12px] font-semibold text-tinta-400">Pasado</span>}
                </button>
              )
            }
            const r = e.r
            const mia = r.usuarioId === miId
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => alElegir(r.fechaReserva)}
                className="flex min-h-16 w-full items-center gap-3.5 px-4 py-3 text-left active:bg-tinta-900/4"
              >
                <span className={`w-10 shrink-0 text-center ${pasado ? 'text-tinta-400' : 'text-tinta-900'}`}>
                  <span className="block text-[11px] font-bold uppercase">{diaSemanaCorto(r.fechaReserva)}</span>
                  <span className="block font-display text-[22px] leading-none font-semibold">
                    {deDia(r.fechaReserva).getDate()}
                  </span>
                </span>
                <span
                  className={`grid size-10 shrink-0 place-items-center rounded-xl font-display text-[15px] font-semibold
                    ${mia ? 'bg-azafran-400 text-tinta-900' : 'bg-tinta-900 text-azafran-300'} ${pasado ? 'opacity-50' : ''}`}
                >
                  {iniciales(r.usuarioNombre)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block truncate font-semibold ${pasado ? 'text-tinta-500' : ''}`}>
                    {mia ? `${r.usuarioNombre} (tú)` : r.usuarioNombre}
                  </span>
                  {r.descripcion && <span className="block truncate text-[14px] text-tinta-500">{r.descripcion}</span>}
                </span>
                {pasado && <span className="shrink-0 text-[12px] font-semibold text-tinta-400">Pasado</span>}
                {!pasado && !r.confirmada && <EtiquetaPendiente />}
              </button>
            )
          })}
        </Tarjeta>
      )}
    </section>
  )
}

function MisProximas({ alElegir }: { alElegir: (d: Dia) => void }) {
  const { yo } = useAuth()
  const { data, isLoading } = useMisProximas(yo?.usuario_id)

  return (
    <section>
      <h2 className="mb-3 px-1 font-sans text-[12px] font-bold tracking-[0.14em] text-tinta-500 uppercase">Tus próximos días</h2>
      {isLoading ? (
        <Cargando />
      ) : !data?.length ? (
        <Tarjeta className="flex items-center gap-4 p-5 text-tinta-600">
          <CalendarPlus className="size-6 shrink-0 text-tinta-400" aria-hidden />
          <p className="text-[15px] leading-snug">No tienes días reservados. Toca un día libre del calendario para reservarlo.</p>
        </Tarjeta>
      ) : (
        <ul className="space-y-2.5">
          {data.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => alElegir(r.fechaReserva)}
                className="flex w-full items-center gap-4 rounded-3xl bg-papel-50 p-3 pr-4 text-left shadow-tarjeta active:scale-[0.99]"
              >
                <span className="grid w-14 shrink-0 place-items-center rounded-2xl bg-azafran-400 py-2 text-tinta-900">
                  <span className="text-[11px] font-bold uppercase">{diaSemanaCorto(r.fechaReserva)}</span>
                  <span className="font-display text-[24px] leading-none font-semibold">{deDia(r.fechaReserva).getDate()}</span>
                  <span className="text-[11px] font-bold uppercase">{mesCorto(r.fechaReserva)}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{r.descripcion || 'Día reservado'}</span>
                  <span className="block truncate text-[14px] text-tinta-500">{fechaLarga(r.fechaReserva)}</span>
                </span>
                {!r.confirmada ? <EtiquetaPendiente /> : cuandoEs(r.fechaReserva) && (
                  <span className="shrink-0 rounded-full bg-tinta-900 px-2.5 py-1 text-[11px] font-bold text-azafran-300">
                    {cuandoEs(r.fechaReserva)}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function HojaDia({ dia, mes, alCerrar, alTerminar }: {
  dia?: Dia
  mes: Dia
  alCerrar: () => void
  alTerminar: (texto: string) => void
}) {
  const { yo, tiene } = useAuth()
  const { data: reservas } = useReservasDelMes(dia ? inicioDeMes(dia) : mes)
  const { data: comunes } = useDiasComunes(dia ? inicioDeMes(dia) : mes)
  const reserva = dia ? reservas?.find((r) => r.fechaReserva === dia) : undefined
  const comun = dia ? comunes?.find((c) => c.fecha === dia) : undefined
  const reservar = useReservar()
  const cancelar = useCancelar()
  const marcar = useMarcarComun()
  const quitar = useQuitarComun()
  const [descripcion, setDescripcion] = useState('')
  const [titulo, setTitulo] = useState('')
  const [modo, setModo] = useState<'reservar' | 'comun'>('reservar')
  const [confirmando, setConfirmando] = useState(false)
  const pasado = dia !== undefined && dia < hoy()
  const mia = reserva?.usuarioId === yo?.usuario_id
  const gestiona = tiene(P.RESERVAS_EDITAR)
  const aprueba = tiene(P.RESERVAS_APROBAR)
  const error = reservar.error ?? cancelar.error ?? marcar.error ?? quitar.error

  function cerrar() {
    setDescripcion('')
    setTitulo('')
    setModo('reservar')
    setConfirmando(false)
    reservar.reset()
    cancelar.reset()
    marcar.reset()
    quitar.reset()
    alCerrar()
  }

  return (
    <Hoja abierta={dia !== undefined} alCerrar={cerrar} titulo={dia ? fechaLarga(dia) : ''}>
      {dia && (
        <div className="space-y-4">
          {error && <Aviso>{error instanceof ErrorApi ? error.message : 'Algo ha ido mal.'}</Aviso>}

          {comun ? (
            <>
              <div className="flex items-center gap-3.5 rounded-2xl bg-oliva-50 p-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-oliva-600 text-papel-50">
                  <UsersRound className="size-5" aria-hidden />
                </span>
                <div className="min-w-0">
                  <p className="font-semibold">{comun.titulo}</p>
                  <p className="text-[14px] text-oliva-600">Día común para todo el local. No se puede reservar.</p>
                </div>
              </div>
              {gestiona && !pasado && (
                <Boton
                  variante="secundario"
                  bloque
                  cargando={quitar.isPending}
                  onClick={() => quitar.mutate(comun.id!, { onSuccess: () => alTerminar('El día vuelve a estar libre') })}
                >
                  Quitar día común
                </Boton>
              )}
            </>
          ) : reserva ? (
            <>
              <div className="flex items-center gap-3.5 rounded-2xl bg-papel-50 p-4">
                <span
                  className={`grid size-11 shrink-0 place-items-center rounded-xl font-display font-semibold
                    ${mia ? 'bg-azafran-400 text-tinta-900' : 'bg-tinta-900 text-azafran-300'}`}
                >
                  {iniciales(reserva.usuarioNombre)}
                </span>
                <div className="min-w-0">
                  <p className="font-semibold">{mia ? 'Reservado por ti' : `Reservado por ${reserva.usuarioNombre}`}</p>
                  {reserva.descripcion && <p className="text-[14px] text-tinta-600">{reserva.descripcion}</p>}
                </div>
              </div>

              {!pasado && !reserva.confirmada && (
                aprueba ? (
                  <AprobarORechazar reserva={reserva} alDecidir={alTerminar} />
                ) : (
                  <p className="rounded-2xl bg-azafran-200/50 px-4 py-3 text-[14px] leading-snug text-tinta-700">
                    <b>Pendiente de aprobar.</b> El día queda apartado; {mia ? 'te llegará un email' : 'la junta lo aprobará'} en cuanto
                    {mia ? ' la junta lo apruebe.' : ' lo vea.'}
                  </p>
                )
              )}

              {!pasado && (mia || gestiona) && tiene(P.RESERVAS_CANCELAR) &&
                (confirmando ? (
                  <div className="space-y-3 rounded-2xl bg-alhena-50 p-4">
                    <p className="text-[15px] text-alhena-600">
                      {mia ? 'El día quedará libre para otros socios.' : `Se cancelará la reserva de ${reserva.usuarioNombre}.`}
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      <Boton variante="secundario" onClick={() => setConfirmando(false)}>Mantener</Boton>
                      <Boton
                        variante="peligro"
                        cargando={cancelar.isPending}
                        onClick={() => cancelar.mutate(reserva.id!, { onSuccess: () => alTerminar('Reserva cancelada') })}
                      >
                        Cancelar día
                      </Boton>
                    </div>
                  </div>
                ) : (
                  <Boton
                    variante="secundario"
                    bloque
                    className="!text-alhena-600"
                    icono={<Trash2 className="size-5" aria-hidden />}
                    onClick={() => setConfirmando(true)}
                  >
                    Cancelar reserva
                  </Boton>
                ))}
            </>
          ) : pasado ? (
            <p className="text-tinta-500">Este día ya ha pasado.</p>
          ) : gestiona && modo === 'comun' ? (
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault()
                marcar.mutate({ fecha: dia, titulo: titulo.trim() }, { onSuccess: () => alTerminar('Día marcado como común') })
              }}
            >
              <SelectorModo modo={modo} setModo={setModo} />
              <p className="text-tinta-600">Nadie podrá reservarlo. Todos los socios verán el título en el calendario.</p>
              <div>
                <label htmlFor="titulo" className="mb-1.5 block text-[13px] font-semibold text-tinta-700">Título</label>
                <input
                  id="titulo"
                  value={titulo}
                  onChange={(e) => setTitulo(e.target.value)}
                  maxLength={120}
                  placeholder="Fiestas, reunión de junta…"
                  className="block h-13 w-full rounded-2xl border-0 bg-papel-50 px-4 ring-1 ring-tinta-900/12 ring-inset
                    placeholder:text-tinta-400 focus:ring-2 focus:ring-oliva-600 focus:outline-none"
                />
              </div>
              <Boton
                type="submit"
                bloque
                disabled={!titulo.trim()}
                cargando={marcar.isPending}
                className="!bg-oliva-600"
                icono={<UsersRound className="size-5" aria-hidden />}
              >
                Marcar como día común
              </Boton>
            </form>
          ) : tiene(P.RESERVAS_CREAR) ? (
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault()
                reservar.mutate(
                  { fecha: dia, descripcion: descripcion.trim() },
                  { onSuccess: (r) => alTerminar(r?.confirmada ? '¡Día reservado!' : 'Reservado. Falta que lo apruebe la junta') },
                )
              }}
            >
              {gestiona && <SelectorModo modo={modo} setModo={setModo} />}
              <p className="text-tinta-600">El día está libre. Al reservarlo, el local queda para ti.</p>
              <div>
                <label htmlFor="descripcion" className="mb-1.5 block text-[13px] font-semibold text-tinta-700">
                  Motivo <span className="font-normal text-tinta-400">(opcional)</span>
                </label>
                <input
                  id="descripcion"
                  value={descripcion}
                  onChange={(e) => setDescripcion(e.target.value)}
                  maxLength={200}
                  placeholder="Cumpleaños, comida familiar…"
                  className="block h-13 w-full rounded-2xl border-0 bg-papel-50 px-4 ring-1 ring-tinta-900/12 ring-inset
                    placeholder:text-tinta-400 focus:ring-2 focus:ring-azafran-500 focus:outline-none"
                />
              </div>
              <Boton type="submit" bloque cargando={reservar.isPending} icono={<CalendarPlus className="size-5" aria-hidden />}>
                Reservar este día
              </Boton>
            </form>
          ) : (
            <p className="text-tinta-500">Día libre.</p>
          )}
        </div>
      )}
    </Hoja>
  )
}

/** Para quien gestiona: reservar el día para sí o marcarlo como común. */
function SelectorModo({ modo, setModo }: { modo: 'reservar' | 'comun'; setModo: (m: 'reservar' | 'comun') => void }) {
  const opciones = [
    { id: 'reservar' as const, texto: 'Reservar' },
    { id: 'comun' as const, texto: 'Día común' },
  ]
  return (
    <div role="radiogroup" aria-label="Qué hacer con el día" className="grid grid-cols-2 gap-1 rounded-2xl bg-tinta-900/6 p-1">
      {opciones.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={modo === o.id}
          onClick={() => setModo(o.id)}
          className={`min-h-11 rounded-xl text-[15px] font-semibold transition-colors
            ${modo === o.id ? 'bg-elegido text-tinta-900 shadow-tarjeta' : 'text-tinta-500'}`}
        >
          {o.texto}
        </button>
      ))}
    </div>
  )
}

function EtiquetaPendiente() {
  return (
    <span className="shrink-0 rounded-full bg-azafran-200 px-2.5 py-1 text-[11px] font-bold text-azafran-700">
      Sin aprobar
    </span>
  )
}

function iniciales(nombre?: string) {
  return (nombre ?? '?')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('')
}
