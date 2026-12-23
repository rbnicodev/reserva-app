import { useMemo, useState } from 'react'
import { Minus, Plus, Trash2, UserRound, X } from 'lucide-react'
import { ErrorApi } from '../../api/cliente'
import { Aviso, Boton } from '../../componentes/ui'
import { euros } from '../../lib/dinero'
import {
  useBorrarReserva, useGuardarReserva, type Comensal, type Menu, type Modo, type Plato, type ReservaMesa, type TipoPlato,
} from './api'

const TIPOS: { tipo: TipoPlato; titulo: string; obligatorio?: boolean }[] = [
  { tipo: 'entrante', titulo: 'Entrante' },
  { tipo: 'principal', titulo: 'Principal', obligatorio: true },
  { tipo: 'postre', titulo: 'Postre' },
]

const CAMPO: Record<TipoPlato, keyof Comensal> = { entrante: 'entranteId', principal: 'principalId', postre: 'postreId' }

/**
 * Formulario de una reserva de mesa: un bloque por adulto con sus platos y un contador de niños.
 * En modo SOLO_AUMENTAR no se pueden quitar los comensales que ya había (el backend lo exige igual).
 */
export function EditorReserva({ turnoId, menu, modo, reserva, usuarioId, paraQuien, alTerminar, alCancelar }: {
  turnoId: number
  menu: Menu
  modo: Modo
  reserva?: ReservaMesa
  /** Gestor reservando para otro socio */
  usuarioId?: number
  paraQuien?: string
  alTerminar: (texto: string) => void
  alCancelar: () => void
}) {
  const platos = useMemo(() => (menu.platos ?? []).filter((p) => p.disponible), [menu])
  const porTipo = (tipo: TipoPlato) => platos.filter((p) => p.tipo === tipo)
  const unicoPrincipal = porTipo('principal').length === 1 ? porTipo('principal')[0].id : undefined

  const [comensales, setComensales] = useState<Comensal[]>(() =>
    reserva?.detalle?.length
      ? reserva.detalle.map((c) => ({ entranteId: c.entranteId, principalId: c.principalId, postreId: c.postreId }))
      : [{ principalId: unicoPrincipal }],
  )
  const [ninos, setNinos] = useState(reserva?.ninos ?? 0)
  const minimoAdultos = modo === 'SOLO_AUMENTAR' ? (reserva?.comensales ?? 0) : 0
  const minimoNinos = modo === 'SOLO_AUMENTAR' ? (reserva?.ninos ?? 0) : 0

  const guardar = useGuardarReserva(turnoId)
  const borrar = useBorrarReserva()
  const [confirmarBorrado, setConfirmarBorrado] = useState(false)
  const error = guardar.error ?? borrar.error

  const total = comensales.length * (menu.precioAdulto ?? 0) + ninos * (menu.precioNino ?? 0)
  const faltanPrincipales = comensales.some((c) => !c.principalId)

  function elegir(i: number, tipo: TipoPlato, id?: number) {
    setComensales((cs) => cs.map((c, j) => (j === i ? { ...c, [CAMPO[tipo]]: id } : c)))
  }

  return (
    <div className="space-y-4 pb-28">
      {paraQuien && (
        <div className="flex items-center gap-2 rounded-2xl bg-azafran-200/60 px-4 py-3 text-[15px] font-semibold">
          <UserRound className="size-5" aria-hidden /> Reserva para {paraQuien}
        </div>
      )}
      {modo === 'SOLO_AUMENTAR' && !usuarioId && (
        <Aviso tipo="exito">Ya ha pasado el plazo de borrado: puedes añadir comensales, pero no quitar los que había.</Aviso>
      )}
      {error && <Aviso>{error instanceof ErrorApi ? error.message : 'Algo ha ido mal.'}</Aviso>}

      {comensales.map((c, i) => (
        <section key={i} className="rounded-3xl bg-papel-50 p-4 shadow-tarjeta">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-display text-[18px] font-semibold">Comensal {i + 1}</h3>
            {comensales.length > 1 && i >= minimoAdultos && (
              <button
                type="button"
                aria-label={`Quitar comensal ${i + 1}`}
                onClick={() => setComensales((cs) => cs.filter((_, j) => j !== i))}
                className="-mr-2 grid size-10 place-items-center rounded-full text-tinta-400 active:bg-tinta-900/5"
              >
                <X className="size-5" aria-hidden />
              </button>
            )}
          </div>
          <div className="space-y-3">
            {TIPOS.filter((t) => porTipo(t.tipo).length > 0).map((t) => (
              <SelectorPlato
                key={t.tipo}
                titulo={t.titulo}
                obligatorio={t.obligatorio}
                platos={porTipo(t.tipo)}
                valor={c[CAMPO[t.tipo]]}
                alElegir={(id) => elegir(i, t.tipo, id)}
              />
            ))}
          </div>
        </section>
      ))}

      <Boton
        variante="secundario"
        bloque
        icono={<Plus className="size-5" aria-hidden />}
        onClick={() => setComensales((cs) => [...cs, { principalId: unicoPrincipal }])}
      >
        Añadir adulto
      </Boton>

      <section className="flex items-center justify-between rounded-3xl bg-papel-50 p-4 shadow-tarjeta">
        <div>
          <h3 className="font-semibold">Niños</h3>
          <p className="text-[13px] text-tinta-500">
            {menu.precioNino ? `${euros(menu.precioNino)} cada uno` : 'Sin elegir platos · gratis'}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Un niño menos"
            disabled={ninos <= minimoNinos}
            onClick={() => setNinos((n) => n - 1)}
            className="grid size-11 place-items-center rounded-full bg-papel-200 active:bg-papel-300 disabled:opacity-30"
          >
            <Minus className="size-5" aria-hidden />
          </button>
          <span aria-live="polite" className="w-10 text-center font-display text-[22px] font-semibold tabular-nums">{ninos}</span>
          <button
            type="button"
            aria-label="Un niño más"
            onClick={() => setNinos((n) => n + 1)}
            className="grid size-11 place-items-center rounded-full bg-papel-200 active:bg-papel-300"
          >
            <Plus className="size-5" aria-hidden />
          </button>
        </div>
      </section>

      {reserva && (modo === 'LIBRE') && (
        confirmarBorrado ? (
          <div className="space-y-3 rounded-2xl bg-alhena-50 p-4">
            <p className="text-[15px] text-alhena-600">Se borrará la reserva entera y se descontará de tus menús.</p>
            <div className="grid grid-cols-2 gap-3">
              <Boton variante="secundario" onClick={() => setConfirmarBorrado(false)}>Mantener</Boton>
              <Boton
                variante="peligro"
                cargando={borrar.isPending}
                onClick={() => borrar.mutate(reserva.id!, { onSuccess: () => alTerminar('Reserva borrada') })}
              >
                Borrar
              </Boton>
            </div>
          </div>
        ) : (
          <Boton
            variante="fantasma"
            bloque
            className="!text-alhena-600"
            icono={<Trash2 className="size-5" aria-hidden />}
            onClick={() => setConfirmarBorrado(true)}
          >
            Borrar reserva
          </Boton>
        )
      )}

      {/* Barra fija con el total, encima de la barra de pestañas */}
      <div className="barra-accion fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 border-t border-tinta-900/8 bg-papel-50/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-lg items-center gap-3 px-5 py-3">
          <button type="button" onClick={alCancelar} className="min-h-12 px-2 text-[15px] font-semibold text-tinta-500">
            Cancelar
          </button>
          <div className="ml-auto text-right">
            <p className="text-[12px] text-tinta-500">
              {comensales.length} {comensales.length === 1 ? 'adulto' : 'adultos'}
              {ninos > 0 && ` · ${ninos} ${ninos === 1 ? 'niño' : 'niños'}`}
            </p>
            <p className="font-display text-[20px] leading-tight font-semibold">{euros(total)}</p>
          </div>
          <Boton
            disabled={faltanPrincipales}
            cargando={guardar.isPending}
            onClick={() =>
              guardar.mutate(
                { reservaId: reserva?.id, datos: { ninos, comensales, usuarioId } },
                { onSuccess: () => alTerminar(reserva ? 'Reserva actualizada' : '¡Mesa reservada!') },
              )
            }
          >
            {reserva ? 'Guardar' : 'Reservar'}
          </Boton>
        </div>
      </div>
    </div>
  )
}

/** Platos de un tipo como fichas: tocar elige; en los opcionales, tocar el elegido lo quita. */
function SelectorPlato({ titulo, obligatorio, platos, valor, alElegir }: {
  titulo: string
  obligatorio?: boolean
  platos: Plato[]
  valor?: number
  alElegir: (id?: number) => void
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-[13px] font-semibold text-tinta-600">
        {titulo} {!obligatorio && <span className="font-normal text-tinta-400">(opcional)</span>}
      </legend>
      <div className="flex flex-wrap gap-2">
        {platos.map((p) => {
          const elegido = valor === p.id
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={elegido}
              onClick={() => alElegir(elegido && !obligatorio ? undefined : p.id)}
              className={`min-h-11 rounded-2xl px-3.5 py-2 text-left text-[15px] font-semibold transition-colors
                ${elegido ? 'bg-tinta-900 text-papel-50' : 'bg-papel-100 text-tinta-800 ring-1 ring-tinta-900/10 ring-inset active:bg-papel-200'}`}
            >
              {p.nombre}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}
