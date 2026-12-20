import { useState, type ReactNode } from 'react'
import { Link, Navigate, useParams } from 'react-router'
import { HandCoins, Receipt, Search, Undo2, BadgeMinus } from 'lucide-react'
import { useAuth } from '../../auth/AuthProvider'
import { P } from '../../auth/permisos'
import { Cabecera } from '../../componentes/Cabecera'
import { Aviso, Boton, Cargando, Tarjeta } from '../../componentes/ui'
import { euros } from '../../lib/dinero'
import { useExencion, useLibro, useSocio, useSocios, type SocioSaldo } from './api'
import { Etiqueta, FilaMovimiento, Seccion } from './comun'

type Orden = 'deben' | 'nombre'

/** Saldos de todos los socios: primero los que más deben. */
export function Socios() {
  const { tiene } = useAuth()
  const { data, isLoading, isError } = useSocios(tiene(P.PAGOS_LISTAR))
  const [busqueda, setBusqueda] = useState('')
  const [orden, setOrden] = useState<Orden>('deben')

  if (!tiene(P.PAGOS_LISTAR)) return <Navigate to="/pagos" replace />

  const texto = busqueda.trim().toLowerCase()
  const lista = (data ?? [])
    .filter((s) => !texto || s.nombre?.toLowerCase().includes(texto))
    .sort((a, b) => (orden === 'nombre' ? (a.nombre ?? '').localeCompare(b.nombre ?? '', 'es') : (b.saldo ?? 0) - (a.saldo ?? 0)))
  const deudores = (data ?? []).filter((s) => (s.saldo ?? 0) > 0).length

  return (
    <>
      <Cabecera titulo="Socios" volver />
      <main className="mx-auto max-w-lg space-y-4 px-5 pb-8">
        <div className="relative">
          <Search className="pointer-events-none absolute inset-y-0 left-4 my-auto size-5 text-tinta-400" aria-hidden />
          <input type="search" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar socio"
            aria-label="Buscar socio"
            className="block h-12 w-full rounded-2xl border-0 bg-papel-50 pr-4 pl-12 ring-1 ring-tinta-900/12 ring-inset
              focus:ring-2 focus:ring-azafran-500 focus:outline-none" />
        </div>
        <div className="flex items-center justify-between px-1 text-[13px]">
          <span className="text-tinta-500">
            {data ? `${data.length} socios · ${deudores} con deuda` : ''}
          </span>
          <button type="button" onClick={() => setOrden(orden === 'deben' ? 'nombre' : 'deben')} className="font-semibold text-azafran-700">
            {orden === 'deben' ? 'Ordenar por nombre' : 'Ordenar por deuda'}
          </button>
        </div>
        {isLoading ? (
          <Cargando />
        ) : isError ? (
          <Aviso>No se han podido cargar los socios.</Aviso>
        ) : (
          <Tarjeta className="divide-y divide-tinta-900/6 overflow-hidden">
            {lista.map((s) => <FilaSocio key={s.usuarioId} s={s} />)}
          </Tarjeta>
        )}
      </main>
    </>
  )
}

function FilaSocio({ s }: { s: SocioSaldo }) {
  const saldo = s.saldo ?? 0
  return (
    <Link to={`/pagos/socios/${s.usuarioId}`} className="flex min-h-15 items-center gap-3 px-4 py-3 active:bg-tinta-900/4">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-papel-200 font-display text-[17px] font-semibold text-tinta-700">
        {(s.nombre ?? '?').charAt(0).toUpperCase()}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{s.nombre}</span>
        <span className="flex gap-1.5">
          {s.exentoCuota && <Etiqueta>Exento</Etiqueta>}
          {!s.activo && <Etiqueta>De baja</Etiqueta>}
          {(s.gastosPendientes ?? 0) > 0 && <Etiqueta tono="bg-azafran-200 text-azafran-700">Gasto por revisar</Etiqueta>}
        </span>
      </span>
      <span className="text-right">
        <span className={`block font-semibold tabular-nums ${saldo > 0 ? 'text-alhena-600' : saldo < 0 ? 'text-oliva-600' : 'text-tinta-400'}`}>
          {saldo === 0 ? 'Al día' : euros(Math.abs(saldo))}
        </span>
        {saldo !== 0 && <span className="block text-[12px] text-tinta-500">{saldo > 0 ? 'debe' : 'a su favor'}</span>}
      </span>
    </Link>
  )
}

/** Cuenta de un socio vista por el tesorero: saldo, acciones rápidas y movimientos. */
export function Socio() {
  const id = Number(useParams().id)
  const { tiene } = useAuth()
  const { data: s, isLoading } = useSocio(id)
  const movimientos = useLibro({ usuarioId: id }, tiene(P.PAGOS_LISTAR))
  const exencion = useExencion()
  const gestor = tiene(P.PAGOS_PROCESAR)

  if (!tiene(P.PAGOS_LISTAR)) return <Navigate to="/pagos" replace />
  if (isLoading || !s) return <><Cabecera titulo="Socio" volver /><Cargando /></>

  const saldo = s.saldo ?? 0
  return (
    <>
      <Cabecera titulo={s.nombre ?? 'Socio'} volver />
      <main className="mx-auto max-w-lg space-y-5 px-5 pb-8">
        <Tarjeta className="p-5">
          <p className="text-[13px] font-semibold text-tinta-500">{saldo > 0 ? 'Debe' : saldo < 0 ? 'A su favor' : 'Saldo'}</p>
          <p className={`font-display text-[40px] leading-tight font-semibold tabular-nums ${saldo > 0 ? 'text-alhena-600' : ''}`}>
            {saldo === 0 ? 'Al día' : euros(Math.abs(saldo))}
          </p>
          {gestor && (
            <div className="mt-4 grid grid-cols-4 gap-2">
              <Accion a={`/pagos/apuntar?tipo=COBRO&socio=${id}`} icono={<HandCoins className="size-5" />} texto="Cobrar" />
              <Accion a={`/pagos/apuntar?tipo=CARGO&socio=${id}`} icono={<Receipt className="size-5" />} texto="Cargar" />
              <Accion a={`/pagos/apuntar?tipo=ABONO&socio=${id}`} icono={<BadgeMinus className="size-5" />} texto="Abonar" />
              <Accion a={`/pagos/apuntar?tipo=PAGO_SOCIO&socio=${id}`} icono={<Undo2 className="size-5" />} texto="Devolver" />
            </div>
          )}
        </Tarjeta>

        {gestor && (
          <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl bg-papel-50 px-4 ring-1 ring-tinta-900/8">
            <span className="flex-1">
              <span className="block font-semibold">Exento de cuota</span>
              <span className="block text-[13px] text-tinta-500">No se le carga la cuota mensual</span>
            </span>
            <input type="checkbox" checked={Boolean(s.exentoCuota)} disabled={exencion.isPending}
              onChange={(e) => exencion.mutate({ id, exento: e.target.checked })} className="size-6 accent-tinta-900" />
          </label>
        )}

        <Seccion titulo="Movimientos">
          {movimientos.isLoading ? (
            <Cargando />
          ) : !movimientos.data?.length ? (
            <p className="px-1 text-tinta-500">Sin movimientos.</p>
          ) : (
            <>
              <Tarjeta className="divide-y divide-tinta-900/6 overflow-hidden">
                {movimientos.data.map((m) => <FilaMovimiento key={m.id} m={m} vista="socio" a={`/pagos/movimientos/${m.id}`} />)}
              </Tarjeta>
              {movimientos.hasNextPage && (
                <Boton variante="fantasma" bloque className="mt-2" cargando={movimientos.isFetchingNextPage}
                  onClick={() => movimientos.fetchNextPage()}>Ver anteriores</Boton>
              )}
            </>
          )}
        </Seccion>
      </main>
    </>
  )
}

function Accion({ a, icono, texto }: { a: string; icono: ReactNode; texto: string }) {
  return (
    <Link to={a} className="flex flex-col items-center gap-1 rounded-2xl bg-papel-200/70 py-3 text-[13px] font-semibold active:bg-papel-200">
      {icono}
      {texto}
    </Link>
  )
}
