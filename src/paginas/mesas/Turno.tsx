import { useState } from 'react'
import { Navigate, useParams } from 'react-router'
import { CalendarClock, CheckCircle2, Lock, Pencil } from 'lucide-react'
import { useAuth } from '../../auth/AuthProvider'
import { P } from '../../auth/permisos'
import { Cabecera } from '../../componentes/Cabecera'
import { Patron } from '../../componentes/marca'
import { Aviso, Boton, Cargando, Tarjeta } from '../../componentes/ui'
import { euros } from '../../lib/dinero'
import { fechaLarga, hora, limiteCorto } from '../../lib/fechas'
import { useMenu, useMisReservas, useTurno, type Menu, type Modo, type ReservaMesa, type TurnoProximo } from './api'
import { Aforo } from './Mesas'
import { EditorReserva } from './EditorReserva'
import { GestionMenu, GestionReservas } from './GestionTurno'

type Pestana = 'mia' | 'reservas' | 'menu'

export function Turno() {
  const id = Number(useParams().id)
  const { tiene } = useAuth()
  const gestor = tiene(P.MESAS_GESTIONAR)
  const { data: turno, isLoading } = useTurno(id)
  const { data: menu } = useMenu(id)
  const [pestana, setPestana] = useState<Pestana>('mia')
  const [notificacion, setNotificacion] = useState<string>()

  if (!tiene(P.MESAS_LISTAR, P.MESAS_RESERVAR)) return <Navigate to="/" replace />
  if (isLoading) return <Cargando />
  if (!turno) return <Navigate to="/mesas" replace />

  function notificar(texto: string) {
    setNotificacion(texto)
    window.setTimeout(() => setNotificacion((t) => (t === texto ? undefined : t)), 2800)
  }

  return (
    <>
      <Cabecera titulo={turno.nombre ?? 'Turno'} volver />
      <main className="mx-auto max-w-lg space-y-5 px-5 pb-8">
        <Resumen turno={turno} />

        {gestor && (
          <div role="tablist" className="grid grid-cols-3 gap-1 rounded-2xl bg-tinta-900/6 p-1">
            {([['mia', 'Mi reserva'], ['reservas', 'Reservas'], ['menu', 'Menú']] as [Pestana, string][]).map(([p, texto]) => (
              <button
                key={p}
                role="tab"
                type="button"
                aria-selected={pestana === p}
                onClick={() => setPestana(p)}
                className={`min-h-11 rounded-xl text-[14px] font-semibold transition-colors
                  ${pestana === p ? 'bg-papel-50 text-tinta-900 shadow-tarjeta' : 'text-tinta-500'}`}
              >
                {texto}
              </button>
            ))}
          </div>
        )}

        {!menu ? (
          <Cargando />
        ) : pestana === 'reservas' && gestor ? (
          <GestionReservas turno={turno} menu={menu} notificar={notificar} />
        ) : pestana === 'menu' && gestor ? (
          <GestionMenu turno={turno} menu={menu} notificar={notificar} />
        ) : (
          <MiReserva turno={turno} menu={menu} notificar={notificar} />
        )}
      </main>

      {notificacion && (
        <div
          role="status"
          className="fixed inset-x-5 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-sm
            animate-entrar items-center gap-3 rounded-2xl bg-tinta-900 px-4 py-3.5 text-[15px] font-semibold text-papel-50 shadow-flotante"
        >
          <CheckCircle2 className="size-5 shrink-0 text-azafran-300" aria-hidden />
          {notificacion}
        </div>
      )}
    </>
  )
}

function Resumen({ turno: t }: { turno: TurnoProximo }) {
  const modo = t.modo as Modo
  return (
    <section className="relative isolate overflow-hidden rounded-3xl bg-tinta-900 p-5 text-papel-100 shadow-tarjeta">
      <Patron className="text-azafran-300 opacity-[0.07]" tamano={44} />
      <p className="text-[12px] font-bold tracking-[0.14em] text-azafran-300 uppercase">{t.programaNombre}</p>
      <p className="mt-1 font-display text-[24px] leading-tight font-semibold">{fechaLarga(t.fecha!)}</p>
      <p className="text-[15px] text-papel-100/75">
        {hora(t.horaInicio)} h · {t.precioAdulto == null ? 'menú por confirmar' : `menú ${euros(t.precioAdulto)}`}
        {t.precioNino ? ` · niños ${euros(t.precioNino)}` : ''}
      </p>
      <div className="mt-4">
        <p className="mb-1 text-[12px] font-semibold text-papel-100/60">Adultos apuntados</p>
        <Aforo ocupados={t.adultosOcupados!} aforo={t.adultosAforo!} oscuro />
      </div>
      <p className="mt-4 flex items-start gap-2 text-[14px] text-papel-100/85">
        {modo === 'CERRADA' ? (
          <><Lock className="mt-0.5 size-4 shrink-0" aria-hidden /> Reservas cerradas: ya no se pueden hacer cambios.</>
        ) : (
          <>
            <CalendarClock className="mt-0.5 size-4 shrink-0 text-azafran-300" aria-hidden />
            <span>
              Reservas y cambios hasta el <strong>{limiteCorto(t.limiteEdicion!)}</strong>.
              {t.limiteBorrado !== t.limiteEdicion && <> Quitar comensales o borrar, hasta el <strong>{limiteCorto(t.limiteBorrado!)}</strong>.</>}
            </span>
          </>
        )}
      </p>
    </section>
  )
}

export function CartaMenu({ menu }: { menu: Menu }) {
  const platos = (menu.platos ?? []).filter((p) => p.disponible)
  const grupos = [
    { tipo: 'entrante', titulo: 'Entrantes' },
    { tipo: 'principal', titulo: 'Principales' },
    { tipo: 'postre', titulo: 'Postres' },
  ].map((g) => ({ ...g, platos: platos.filter((p) => p.tipo === g.tipo) })).filter((g) => g.platos.length)

  if (!grupos.length) {
    return <p className="text-[15px] text-tinta-500">El cuartelero aún no ha preparado el menú.</p>
  }
  return (
    <div className="space-y-4">
      {grupos.map((g) => (
        <div key={g.tipo}>
          <h3 className="mb-1.5 text-[12px] font-bold tracking-[0.12em] text-azafran-700 uppercase">{g.titulo}</h3>
          <ul className="space-y-1.5">
            {g.platos.map((p) => (
              <li key={p.id}>
                <p className="font-semibold">{p.nombre}</p>
                {p.descripcion && <p className="text-[14px] text-tinta-500">{p.descripcion}</p>}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

function MiReserva({ turno, menu, notificar }: { turno: TurnoProximo; menu: Menu; notificar: (t: string) => void }) {
  const { data: mias } = useMisReservas()
  const reserva = mias?.find((r) => r.id === turno.miReservaId)
  const [editando, setEditando] = useState(false)
  const modo = turno.modo as Modo
  const sinMenu = !turno.platos || turno.precioAdulto == null

  if (editando) {
    return (
      <EditorReserva
        turnoId={turno.id!}
        menu={menu}
        modo={modo}
        reserva={reserva}
        alCancelar={() => {
          setEditando(false)
          window.scrollTo({ top: 0 })
        }}
        alTerminar={(texto) => {
          window.scrollTo({ top: 0 })
          setEditando(false)
          notificar(texto)
        }}
      />
    )
  }

  return (
    <>
      {reserva ? (
        <ResumenReserva reserva={reserva} menu={menu} titulo="Tu reserva">
          {modo !== 'CERRADA' && (
            <Boton variante="secundario" bloque icono={<Pencil className="size-4" aria-hidden />} onClick={() => setEditando(true)}>
              Cambiar reserva
            </Boton>
          )}
        </ResumenReserva>
      ) : turno.miReservaId ? (
        <Cargando />
      ) : modo === 'CERRADA' ? (
        <Aviso>Las reservas para este turno están cerradas. Si necesitas apuntarte, habla con el cuartelero.</Aviso>
      ) : sinMenu ? null : (
        <Boton bloque onClick={() => setEditando(true)}>Reservar mesa</Boton>
      )}

      <Tarjeta className="p-5">
        <h2 className="mb-4 text-[22px] font-semibold">Menú</h2>
        <CartaMenu menu={menu} />
      </Tarjeta>
    </>
  )
}

export function ResumenReserva({ reserva, menu, titulo, children }: {
  reserva: ReservaMesa
  menu: Menu
  titulo: string
  children?: React.ReactNode
}) {
  const nombre = (id?: number) => menu.platos?.find((p) => p.id === id)?.nombre
  return (
    <Tarjeta className="space-y-4 p-5">
      <div className="flex items-baseline justify-between">
        <h2 className="text-[22px] font-semibold">{titulo}</h2>
        <span className="font-display text-[22px] font-semibold">{euros(reserva.precioTotal)}</span>
      </div>
      <ol className="space-y-2">
        {reserva.detalle?.map((c) => (
          <li key={c.orden} className="flex gap-3">
            <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-papel-200 text-[13px] font-bold">{c.orden}</span>
            <span className="text-[15px] leading-snug">
              {[nombre(c.entranteId), nombre(c.principalId), nombre(c.postreId)].filter(Boolean).join(' · ')}
            </span>
          </li>
        ))}
      </ol>
      {!!reserva.ninos && (
        <p className="text-[15px] text-tinta-600">
          + {reserva.ninos} {reserva.ninos === 1 ? 'niño' : 'niños'}
        </p>
      )}
      {children}
    </Tarjeta>
  )
}
