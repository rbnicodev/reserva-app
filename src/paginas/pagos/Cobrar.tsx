import { useMemo, useState } from 'react'
import { Navigate } from 'react-router'
import { Check, Pencil, Search, Undo2 } from 'lucide-react'
import { ErrorApi } from '../../api/cliente'
import { useAuth } from '../../auth/AuthProvider'
import { P } from '../../auth/permisos'
import { Cabecera } from '../../componentes/Cabecera'
import { Aviso, Cargando, Tarjeta } from '../../componentes/ui'
import { euros } from '../../lib/dinero'
import { hoy } from '../../lib/fechas'
import { useAnular, useApuntar, useCobrosDelDia, useCuentas, useResumen, useSocios, type Movimiento, type SocioSaldo } from './api'
import { leerImporte, textoImporte } from './comun'

type Filtro = 'deben' | 'todos'

/**
 * Mesa de cobro: el día que se cobran las cuotas, el tesorero va marcando a cada socio que paga.
 * Cada toque apunta un cobro con el mismo concepto y cuenta; lo cobrado hoy sale del servidor,
 * así que se ve igual tras recargar o desde otro móvil.
 */
export function Cobrar() {
  const { tiene } = useAuth()
  const puede = tiene(P.PAGOS_PROCESAR)
  const fecha = hoy()
  const { data: socios, isLoading, isError } = useSocios(puede)
  const { data: cuentas } = useCuentas()
  const { data: resumen } = useResumen(new Date().getFullYear(), puede)
  const cobros = useCobrosDelDia(fecha, puede)

  const mes = new Date().toLocaleDateString('es-ES', { month: 'long', year: 'numeric' })
  const [concepto, setConcepto] = useState(`Cuota de ${mes}`)
  const [cuentaId, setCuentaId] = useState<number>()
  const [ajustes, setAjustes] = useState(false)
  const [busqueda, setBusqueda] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('deben')

  const activas = cuentas?.filter((c) => c.activa) ?? []
  // La caja suele ser donde entra el dinero en mano
  const cuenta = cuentaId ?? (activas.find((c) => /caja/i.test(c.nombre ?? '')) ?? activas[0])?.id
  const nombreCuenta = activas.find((c) => c.id === cuenta)?.nombre

  const porSocio = useMemo(() => {
    const mapa = new Map<number, Movimiento[]>()
    for (const m of cobros.data ?? []) {
      if (!m.usuarioId) continue
      mapa.set(m.usuarioId, [...(mapa.get(m.usuarioId) ?? []), m])
    }
    return mapa
  }, [cobros.data])

  if (!puede) return <Navigate to="/pagos" replace />

  const totalHoy = (cobros.data ?? []).reduce((t, m) => t + (m.importe ?? 0), 0)
  const texto = busqueda.trim().toLowerCase()
  const lista = (socios ?? [])
    .filter((s) => s.activo || porSocio.has(s.usuarioId!))
    .filter((s) => texto
      ? s.nombre?.toLowerCase().includes(texto)
      : filtro === 'todos' || (s.saldo ?? 0) > 0 || porSocio.has(s.usuarioId!))
    .sort((a, b) => (a.nombre ?? '').localeCompare(b.nombre ?? '', 'es'))
  const deben = (socios ?? []).filter((s) => (s.saldo ?? 0) > 0).length

  return (
    <>
      <Cabecera titulo="Mesa de cobro" volver />
      <main className="mx-auto max-w-lg space-y-4 px-5 pb-8">
        <Tarjeta className="p-4">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-tinta-500">Cobrado hoy</p>
              <p className="font-display text-[32px] leading-tight font-semibold tabular-nums text-oliva-600">{euros(totalHoy)}</p>
              <p className="text-[13px] text-tinta-500">
                {porSocio.size === 1 ? '1 socio' : `${porSocio.size} socios`}
              </p>
            </div>
            <button type="button" onClick={() => setAjustes(!ajustes)} aria-expanded={ajustes}
              className="max-w-[55%] rounded-2xl bg-papel-200/70 px-3 py-2 text-left active:bg-papel-200">
              <span className="block truncate text-[14px] font-semibold">{concepto || 'Sin concepto'}</span>
              <span className="flex items-center gap-1 text-[12px] text-tinta-500">
                {nombreCuenta ?? '—'} <Pencil className="size-3" aria-hidden />
              </span>
            </button>
          </div>
          {ajustes && (
            <div className="mt-4 space-y-3 border-t border-tinta-900/8 pt-4">
              <label className="block">
                <span className="mb-1.5 block text-[13px] font-semibold text-tinta-700">Concepto de los cobros</span>
                <input value={concepto} maxLength={255} onChange={(e) => setConcepto(e.target.value)}
                  className="block h-12 w-full rounded-2xl border-0 bg-papel-50 px-4 ring-1 ring-tinta-900/12 ring-inset focus:ring-2 focus:ring-azafran-500 focus:outline-none" />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-[13px] font-semibold text-tinta-700">Entra en</span>
                <select value={cuenta ?? ''} onChange={(e) => setCuentaId(Number(e.target.value))}
                  className="block h-12 w-full rounded-2xl border-0 bg-papel-50 px-4 ring-1 ring-tinta-900/12 ring-inset focus:ring-2 focus:ring-azafran-500 focus:outline-none">
                  {activas.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                </select>
              </label>
              <p className="text-[13px] text-tinta-500">Se apunta con fecha de hoy. Lo ya cobrado no cambia.</p>
            </div>
          )}
        </Tarjeta>

        <div className="relative">
          <Search className="pointer-events-none absolute inset-y-0 left-4 my-auto size-5 text-tinta-400" aria-hidden />
          <input type="search" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar socio"
            aria-label="Buscar socio"
            className="block h-12 w-full rounded-2xl border-0 bg-papel-50 pr-4 pl-12 ring-1 ring-tinta-900/12 ring-inset
              focus:ring-2 focus:ring-azafran-500 focus:outline-none" />
        </div>
        {!texto && (
          <div className="flex gap-2" role="group" aria-label="Qué socios ver">
            {([['deben', `Deben (${deben})`], ['todos', 'Todos']] as const).map(([clave, etiqueta]) => (
              <button key={clave} type="button" onClick={() => setFiltro(clave)} aria-pressed={filtro === clave}
                className={`h-10 rounded-full px-4 text-[14px] font-semibold
                  ${filtro === clave ? 'bg-tinta-900 text-papel-50' : 'bg-papel-50 text-tinta-700 ring-1 ring-tinta-900/10'}`}>
                {etiqueta}
              </button>
            ))}
          </div>
        )}

        {isLoading || cobros.isLoading ? (
          <Cargando />
        ) : isError || cobros.isError ? (
          <Aviso>No se han podido cargar los socios.</Aviso>
        ) : !lista.length ? (
          <p className="px-1 text-tinta-500">{texto ? 'Nadie con ese nombre.' : 'Nadie debe nada. ¡Todo cobrado!'}</p>
        ) : (
          <Tarjeta className="divide-y divide-tinta-900/6 overflow-hidden">
            {lista.map((s) => (
              <FilaCobro key={s.usuarioId} s={s} cobros={porSocio.get(s.usuarioId!) ?? []} fecha={fecha}
                concepto={concepto.trim() || `Cuota de ${mes}`} cuentaId={cuenta} cuota={resumen?.cuotaMensual ?? 0} />
            ))}
          </Tarjeta>
        )}
      </main>
    </>
  )
}

function FilaCobro({ s, cobros, fecha, concepto, cuentaId, cuota }: {
  s: SocioSaldo
  cobros: Movimiento[]
  fecha: string
  concepto: string
  cuentaId?: number
  cuota: number
}) {
  const apuntar = useApuntar()
  const anular = useAnular()
  const [editando, setEditando] = useState(false)
  const [otro, setOtro] = useState('')
  const [deshacer, setDeshacer] = useState(false)

  const saldo = s.saldo ?? 0
  const cobrado = cobros.reduce((t, m) => t + (m.importe ?? 0), 0)
  // Lo normal es cobrar lo que debe; si está al día y no ha pagado hoy, se sugiere adelantar la cuota
  const sugerido = saldo > 0 ? saldo : cobrado === 0 && cuota > 0 ? cuota : undefined
  const ultimo = cobros.reduce<Movimiento | undefined>((a, b) => (!a || (b.id ?? 0) > (a.id ?? 0) ? b : a), undefined)
  const ocupado = apuntar.isPending || anular.isPending
  const error = apuntar.error ?? anular.error

  function cobrar(importe?: number) {
    if (!importe || !cuentaId) return
    apuntar.mutate(
      { tipo: 'COBRO', fecha, concepto, importe, cuentaId, usuarioId: s.usuarioId },
      { onSuccess: () => { setEditando(false); setOtro('') } },
    )
  }

  function quitarUltimo() {
    if (!ultimo?.id) return
    anular.mutate({ id: ultimo.id, motivo: 'Deshecho en la mesa de cobro' }, { onSuccess: () => setDeshacer(false) })
  }

  return (
    <div className={`px-4 py-3 transition-colors ${cobrado > 0 ? 'bg-oliva-50/70' : ''}`}>
      <div className="flex min-h-12 items-center gap-3">
        {/* Tocar al socio abre "otro importe": pagos parciales, adelantos o redondeos */}
        <button type="button" disabled={editando || deshacer} onClick={() => { setEditando(true); setOtro(textoImporte(sugerido)) }}
          aria-label={`${s.nombre}: cobrar otro importe`}
          className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <span className={`grid size-10 shrink-0 place-items-center rounded-full font-display text-[17px] font-semibold
            ${cobrado > 0 ? 'bg-oliva-600 text-papel-50' : 'bg-papel-200 text-tinta-700'}`}>
            {cobrado > 0 ? <Check className="size-5" aria-label="Cobrado" /> : (s.nombre ?? '?').charAt(0).toUpperCase()}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{s.nombre}</span>
            <span className="flex items-center gap-1 text-[13px] whitespace-nowrap tabular-nums">
              <span className="truncate">
                {cobrado > 0 ? <span className="font-semibold text-oliva-600">Cobrado {euros(cobrado)}</span>
                  : saldo > 0 ? <span className="text-alhena-600">debe {euros(saldo)}</span>
                  : saldo < 0 ? <span className="text-oliva-600">{euros(-saldo)} a favor</span>
                  : <span className="text-tinta-500">Al día</span>}
              </span>
              {!editando && !deshacer && <Pencil className="size-3.5 shrink-0 text-azafran-700" aria-hidden />}
            </span>
          </span>
        </button>
        {sugerido && !editando && !deshacer ? (
          <button type="button" disabled={ocupado || !cuentaId} onClick={() => cobrar(sugerido)}
            className="h-11 shrink-0 rounded-full bg-tinta-900 px-4 text-[14px] font-semibold text-papel-50 tabular-nums active:bg-tinta-800 disabled:opacity-40">
            {apuntar.isPending ? 'Apuntando…' : `Cobrar ${euros(sugerido)}`}
          </button>
        ) : cobrado > 0 && !editando && !deshacer ? (
          <button type="button" disabled={ocupado} onClick={() => setDeshacer(true)}
            className="flex h-11 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[14px] font-semibold text-tinta-700 ring-1 ring-tinta-900/12 active:bg-tinta-900/5">
            <Undo2 className="size-4" aria-hidden /> Deshacer
          </button>
        ) : null}
      </div>

      {deshacer && (
        <div className="mt-2 flex items-center gap-2 pl-13">
          <span className="flex-1 text-[14px]">¿Quitar el cobro de {euros(ultimo?.importe)}?</span>
          <button type="button" disabled={ocupado} onClick={quitarUltimo}
            className="h-10 rounded-full bg-alhena-600 px-4 text-[14px] font-semibold whitespace-nowrap text-papel-50 disabled:opacity-40">
            {anular.isPending ? 'Quitando…' : 'Sí, quitar'}
          </button>
          <button type="button" onClick={() => setDeshacer(false)} className="h-10 px-2 text-[14px] font-semibold text-tinta-500">No</button>
        </div>
      )}

      {editando && (
        <div className="mt-2 flex gap-2 pl-13">
          <div className="relative flex-1">
            <input inputMode="decimal" autoFocus autoComplete="off" onFocus={(e) => e.target.select()} placeholder="0,00" aria-label={`Importe que paga ${s.nombre}`}
              value={otro} onChange={(e) => setOtro(e.target.value.replace(/[^\d.,]/g, ''))}
              onKeyDown={(e) => e.key === 'Enter' && cobrar(leerImporte(otro))}
              className="block h-11 w-full rounded-full border-0 bg-papel-50 pr-9 pl-4 font-semibold tabular-nums ring-1 ring-tinta-900/12 ring-inset focus:ring-2 focus:ring-azafran-500 focus:outline-none" />
            <span className="pointer-events-none absolute inset-y-0 right-4 grid place-items-center font-semibold text-tinta-400">€</span>
          </div>
          <button type="button" disabled={ocupado || !leerImporte(otro) || !cuentaId} onClick={() => cobrar(leerImporte(otro))}
            className="h-11 rounded-full bg-tinta-900 px-4 text-[14px] font-semibold text-papel-50 disabled:opacity-40">
            Cobrar
          </button>
          <button type="button" onClick={() => setEditando(false)} className="h-11 px-2 text-[14px] font-semibold text-tinta-500">
            Cancelar
          </button>
        </div>
      )}

      {error && (
        <p className="mt-2 pl-13 text-[13px] font-semibold text-alhena-600">
          {error instanceof ErrorApi ? error.message : 'No se ha podido apuntar.'}
        </p>
      )}
    </div>
  )
}
