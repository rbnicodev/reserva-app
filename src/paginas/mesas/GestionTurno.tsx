import { useMemo, useState } from 'react'
import { ChefHat, Copy, Eye, EyeOff, Pencil, Plus, Search, Trash2, UserPlus } from 'lucide-react'
import { ErrorApi } from '../../api/cliente'
import { Hoja } from '../../componentes/Hoja'
import { Aviso, Boton, Campo, Cargando, Tarjeta } from '../../componentes/ui'
import { euros } from '../../lib/dinero'
import {
  useBorrarPlato, useCopiarMenu, useGuardarPlato, useProximos, useGuardarPrecios, useReservasDeTurno, useSocios,
  type Menu, type Plato, type ReservaMesa, type TipoPlato, type TurnoProximo,
} from './api'
import { EditorReserva } from './EditorReserva'
import { ResumenReserva } from './Turno'

const TIPOS: { tipo: TipoPlato; titulo: string }[] = [
  { tipo: 'entrante', titulo: 'Entrantes' },
  { tipo: 'principal', titulo: 'Principales' },
  { tipo: 'postre', titulo: 'Postres' },
]

/** Reservas del turno para el cuartelero: recuento para cocina, lista con nombres y edición sin plazos. */
export function GestionReservas({ turno, menu, notificar }: { turno: TurnoProximo; menu: Menu; notificar: (t: string) => void }) {
  const { data: reservas, isLoading } = useReservasDeTurno(turno.id!, true)
  const [editando, setEditando] = useState<{ reserva?: ReservaMesa; usuarioId?: number; nombre?: string }>()
  const [eligiendoSocio, setEligiendoSocio] = useState(false)

  if (editando) {
    return (
      <EditorReserva
        turnoId={turno.id!}
        menu={menu}
        modo="LIBRE"
        reserva={editando.reserva}
        usuarioId={editando.reserva ? undefined : editando.usuarioId}
        paraQuien={editando.nombre}
        alCancelar={() => {
          setEditando(undefined)
          window.scrollTo({ top: 0 })
        }}
        alTerminar={(texto) => {
          window.scrollTo({ top: 0 })
          setEditando(undefined)
          notificar(texto)
        }}
      />
    )
  }
  if (isLoading || !reservas) return <Cargando />

  return (
    <>
      <Cocina reservas={reservas} menu={menu} />

      <Boton bloque icono={<UserPlus className="size-5" aria-hidden />} onClick={() => setEligiendoSocio(true)}>
        Apuntar a un socio
      </Boton>

      <section>
        <h2 className="mb-3 px-1 font-sans text-[12px] font-bold tracking-[0.14em] text-tinta-500 uppercase">
          {reservas.length} {reservas.length === 1 ? 'reserva' : 'reservas'}
        </h2>
        {reservas.length === 0 ? (
          <p className="px-1 text-tinta-500">Nadie se ha apuntado todavía.</p>
        ) : (
          <div className="space-y-3">
            {reservas.map((r) => (
              <ResumenReserva key={r.id} reserva={r} menu={menu} titulo={r.usuarioNombre ?? 'Socio'}>
                <Boton
                  variante="secundario"
                  bloque
                  icono={<Pencil className="size-4" aria-hidden />}
                  onClick={() => setEditando({ reserva: r, nombre: r.usuarioNombre })}
                >
                  Editar
                </Boton>
              </ResumenReserva>
            ))}
          </div>
        )}
      </section>

      <ElegirSocio
        abierta={eligiendoSocio}
        yaApuntados={new Set(reservas.map((r) => r.usuarioId!))}
        alCerrar={() => setEligiendoSocio(false)}
        alElegir={(id, nombre) => {
          setEligiendoSocio(false)
          setEditando({ usuarioId: id, nombre })
        }}
      />
    </>
  )
}

/** Recuento para cocina: adultos, niños y cuántas raciones de cada plato. */
function Cocina({ reservas, menu }: { reservas: ReservaMesa[]; menu: Menu }) {
  const cuenta = useMemo(() => {
    const raciones = new Map<number, number>()
    for (const r of reservas) {
      for (const c of r.detalle ?? []) {
        for (const id of [c.entranteId, c.principalId, c.postreId]) {
          if (id) raciones.set(id, (raciones.get(id) ?? 0) + 1)
        }
      }
    }
    return raciones
  }, [reservas])
  const adultos = reservas.reduce((s, r) => s + (r.comensales ?? 0), 0)
  const ninos = reservas.reduce((s, r) => s + (r.ninos ?? 0), 0)
  const importe = reservas.reduce((s, r) => s + (r.precioTotal ?? 0), 0)

  return (
    <Tarjeta className="p-5">
      <h2 className="flex items-center gap-2 text-[22px] font-semibold">
        <ChefHat className="size-6 text-azafran-700" aria-hidden /> Para cocina
      </h2>
      <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
        {[['Adultos', adultos], ['Niños', ninos], ['Importe', euros(importe)]].map(([t, v]) => (
          <div key={t} className="rounded-2xl bg-papel-100 py-3">
            <dd className="font-display text-[22px] leading-none font-semibold">{v}</dd>
            <dt className="mt-1 text-[12px] font-semibold text-tinta-500">{t}</dt>
          </div>
        ))}
      </dl>
      <div className="mt-4 space-y-3">
        {TIPOS.map(({ tipo, titulo }) => {
          const platos = (menu.platos ?? []).filter((p) => p.tipo === tipo)
          if (!platos.length) return null
          return (
            <div key={tipo}>
              <h3 className="mb-1 text-[12px] font-bold tracking-[0.12em] text-azafran-700 uppercase">{titulo}</h3>
              <ul className="divide-y divide-tinta-900/6">
                {platos.map((p) => (
                  <li key={p.id} className="flex justify-between py-1.5 text-[15px]">
                    <span className={p.disponible ? '' : 'text-tinta-400 line-through'}>{p.nombre}</span>
                    <span className="font-semibold tabular-nums">{cuenta.get(p.id!) ?? 0}</span>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>
    </Tarjeta>
  )
}

function ElegirSocio({ abierta, yaApuntados, alCerrar, alElegir }: {
  abierta: boolean
  yaApuntados: Set<number>
  alCerrar: () => void
  alElegir: (id: number, nombre: string) => void
}) {
  const { data: socios, isLoading } = useSocios(abierta)
  const [filtro, setFiltro] = useState('')
  const visibles = (socios ?? [])
    .filter((s) => s.activo && !yaApuntados.has(s.id!))
    .filter((s) => (s.nombre ?? '').toLowerCase().includes(filtro.trim().toLowerCase()))
    .sort((a, b) => (a.nombre ?? '').localeCompare(b.nombre ?? ''))

  return (
    <Hoja abierta={abierta} alCerrar={alCerrar} titulo="¿A quién apuntas?">
      <div className="relative mb-3">
        <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-tinta-400" aria-hidden />
        <input
          type="search"
          value={filtro}
          onChange={(e) => setFiltro(e.target.value)}
          placeholder="Buscar socio"
          aria-label="Buscar socio"
          className="block h-12 w-full rounded-2xl border-0 bg-papel-50 pr-4 pl-12 ring-1 ring-tinta-900/12 ring-inset
            focus:ring-2 focus:ring-azafran-500 focus:outline-none"
        />
      </div>
      {isLoading ? (
        <Cargando />
      ) : (
        <ul className="max-h-[50dvh] divide-y divide-tinta-900/6 overflow-y-auto rounded-2xl bg-papel-50">
          {visibles.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => alElegir(s.id!, s.nombre ?? '')}
                className="flex min-h-13 w-full items-center px-4 py-3 text-left font-semibold active:bg-tinta-900/4"
              >
                {s.nombre}
              </button>
            </li>
          ))}
          {visibles.length === 0 && <li className="px-4 py-4 text-tinta-500">No hay socios que coincidan.</li>}
        </ul>
      )}
    </Hoja>
  )
}

/** Precios del menú y platos del turno. */
export function GestionMenu({ turno, menu, notificar }: { turno: TurnoProximo; menu: Menu; notificar: (t: string) => void }) {
  const [plato, setPlato] = useState<Partial<Plato> & { tipo: TipoPlato }>()
  const [copiando, setCopiando] = useState(false)

  return (
    <>
      <Boton variante="secundario" bloque icono={<Copy className="size-4" aria-hidden />} onClick={() => setCopiando(true)}>
        Copiar menú de otro turno
      </Boton>
      <Precios key={`${menu.precioAdulto}-${menu.precioNino}`} turnoId={turno.id!} menu={menu} notificar={notificar} />

      {TIPOS.map(({ tipo, titulo }) => {
        const platos = (menu.platos ?? []).filter((p) => p.tipo === tipo)
        return (
          <Tarjeta key={tipo} className="overflow-hidden">
            <div className="flex items-center justify-between px-5 pt-4 pb-2">
              <h2 className="text-[20px] font-semibold">{titulo}</h2>
              <button
                type="button"
                onClick={() => setPlato({ tipo })}
                aria-label={`Añadir ${tipo}`}
                className="-mr-2 grid size-11 place-items-center rounded-full text-azafran-700 active:bg-tinta-900/5"
              >
                <Plus className="size-6" aria-hidden />
              </button>
            </div>
            {platos.length === 0 ? (
              <p className="px-5 pb-4 text-[15px] text-tinta-500">Sin platos.</p>
            ) : (
              <ul className="divide-y divide-tinta-900/6">
                {platos.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => setPlato({ ...p, tipo })}
                      className="flex min-h-14 w-full items-center gap-3 px-5 py-3 text-left active:bg-tinta-900/4"
                    >
                      <span className="min-w-0 flex-1">
                        <span className={`block font-semibold ${p.disponible ? '' : 'text-tinta-400 line-through'}`}>{p.nombre}</span>
                        {p.descripcion && <span className="block truncate text-[14px] text-tinta-500">{p.descripcion}</span>}
                      </span>
                      {!p.disponible && <span className="text-[12px] font-semibold text-tinta-400">Oculto</span>}
                      <Pencil className="size-4 text-tinta-300" aria-hidden />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Tarjeta>
        )
      })}

      <EditorPlato turnoId={turno.id!} plato={plato} alCerrar={() => setPlato(undefined)} notificar={notificar} />
      <CopiarMenu turno={turno} abierta={copiando} alCerrar={() => setCopiando(false)} notificar={notificar} />
    </>
  )
}

function Precios({ turnoId, menu, notificar }: { turnoId: number; menu: Menu; notificar: (t: string) => void }) {
  const comoTexto = (v?: number) => (v === undefined || v === null ? '' : v.toFixed(2).replace('.', ','))
  const [adulto, setAdulto] = useState(comoTexto(menu.precioAdulto))
  const [nino, setNino] = useState(comoTexto(menu.precioNino ?? 0))
  const guardar = useGuardarPrecios(turnoId)
  const numero = (v: string) => Number(v.replace(',', '.'))
  const validos = adulto !== '' && !isNaN(numero(adulto)) && numero(adulto) >= 0 && !isNaN(numero(nino)) && numero(nino) >= 0
  const cambiado = numero(adulto) !== (menu.precioAdulto ?? NaN) || numero(nino) !== (menu.precioNino ?? 0)

  return (
    <Tarjeta className="space-y-4 p-5">
      <h2 className="text-[20px] font-semibold">Precios</h2>
      {guardar.error && <Aviso>{guardar.error instanceof ErrorApi ? guardar.error.message : 'No se han podido guardar.'}</Aviso>}
      <div className="grid grid-cols-2 gap-3">
        <Campo etiqueta="Adulto (€)" name="precio-adulto" inputMode="decimal" value={adulto} onChange={(e) => setAdulto(e.target.value)} />
        <Campo etiqueta="Niño (€)" name="precio-nino" inputMode="decimal" value={nino} onChange={(e) => setNino(e.target.value)} />
      </div>
      <Boton
        bloque
        disabled={!validos || !cambiado}
        cargando={guardar.isPending}
        onClick={() => guardar.mutate({ adulto: numero(adulto), nino: numero(nino) }, { onSuccess: () => notificar('Precios guardados') })}
      >
        Guardar precios
      </Boton>
      <p className="text-[13px] text-tinta-500">Las reservas ya hechas mantienen su precio hasta que se editen.</p>
    </Tarjeta>
  )
}

function EditorPlato({ turnoId, plato, alCerrar, notificar }: {
  turnoId: number
  plato?: Partial<Plato> & { tipo: TipoPlato }
  alCerrar: () => void
  notificar: (t: string) => void
}) {
  return (
    <Hoja abierta={plato !== undefined} alCerrar={alCerrar} titulo={plato?.id ? 'Editar plato' : `Nuevo ${plato?.tipo ?? 'plato'}`}>
      {plato && <FormPlato key={plato.id ?? 'nuevo'} turnoId={turnoId} plato={plato} alCerrar={alCerrar} notificar={notificar} />}
    </Hoja>
  )
}

function FormPlato({ turnoId, plato, alCerrar, notificar }: {
  turnoId: number
  plato: Partial<Plato> & { tipo: TipoPlato }
  alCerrar: () => void
  notificar: (t: string) => void
}) {
  const [nombre, setNombre] = useState(plato.nombre ?? '')
  const [descripcion, setDescripcion] = useState(plato.descripcion ?? '')
  const guardar = useGuardarPlato(turnoId)
  const borrar = useBorrarPlato()
  const error = guardar.error ?? borrar.error
  const terminar = (texto: string) => {
    notificar(texto)
    alCerrar()
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        guardar.mutate(
          { id: plato.id, tipo: plato.tipo, nombre: nombre.trim(), descripcion: descripcion.trim() || undefined, disponible: plato.disponible },
          { onSuccess: () => terminar(plato.id ? 'Plato guardado' : 'Plato añadido') },
        )
      }}
    >
      {error && <Aviso>{error instanceof ErrorApi ? error.message : 'Algo ha ido mal.'}</Aviso>}
      <Campo etiqueta="Nombre" name="nombre-plato" value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={120} />
      <Campo
        etiqueta="Descripción (opcional)"
        name="descripcion-plato"
        value={descripcion}
        onChange={(e) => setDescripcion(e.target.value)}
      />
      <Boton type="submit" bloque disabled={!nombre.trim()} cargando={guardar.isPending}>
        {plato.id ? 'Guardar' : 'Añadir'}
      </Boton>
      {plato.id && (
        <div className="grid grid-cols-2 gap-3">
          <Boton
            type="button"
            variante="secundario"
            icono={plato.disponible ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
            onClick={() =>
              guardar.mutate(
                { id: plato.id, tipo: plato.tipo, nombre: plato.nombre!, descripcion: plato.descripcion, disponible: !plato.disponible },
                { onSuccess: () => terminar(plato.disponible ? 'Plato oculto' : 'Plato visible') },
              )
            }
          >
            {plato.disponible ? 'Ocultar' : 'Mostrar'}
          </Boton>
          <Boton
            type="button"
            variante="secundario"
            className="!text-alhena-600"
            cargando={borrar.isPending}
            icono={<Trash2 className="size-4" aria-hidden />}
            onClick={() => borrar.mutate(plato.id!, { onSuccess: () => terminar('Plato eliminado') })}
          >
            Eliminar
          </Boton>
        </div>
      )}
      {plato.id && (
        <p className="text-[13px] text-tinta-500">
          Si alguien ya lo ha elegido no se puede eliminar: ocúltalo para que no se elija más.
        </p>
      )}
    </form>
  )
}

/** Elige otro turno con menú y copia sus precios y platos a este. */
function CopiarMenu({ turno, abierta, alCerrar, notificar }: {
  turno: TurnoProximo
  abierta: boolean
  alCerrar: () => void
  notificar: (t: string) => void
}) {
  const { data: proximos } = useProximos()
  const copiar = useCopiarMenu(turno.id!)
  const origenes = (proximos ?? []).filter((t) => t.id !== turno.id && t.platos)

  return (
    <Hoja abierta={abierta} alCerrar={alCerrar} titulo="Copiar menú de…">
      {copiar.error && <Aviso>{copiar.error instanceof ErrorApi ? copiar.error.message : 'No se ha podido copiar.'}</Aviso>}
      {origenes.length === 0 ? (
        <p className="text-tinta-500">Ningún otro turno tiene menú todavía.</p>
      ) : (
        <>
          <p className="mb-3 text-[15px] text-tinta-600">Se copian los precios y se añaden los platos que no tenga ya este turno.</p>
          <ul className="max-h-[50dvh] divide-y divide-tinta-900/6 overflow-y-auto rounded-2xl bg-papel-50">
            {origenes.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  disabled={copiar.isPending}
                  onClick={() => copiar.mutate(t.id!, { onSuccess: () => { alCerrar(); notificar('Menú copiado') } })}
                  className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left active:bg-tinta-900/4 disabled:opacity-50"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{t.nombre}</span>
                    <span className="block text-[13px] text-tinta-500">
                      {t.programaNombre} · {t.platos} platos · {euros(t.precioAdulto)}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </Hoja>
  )
}
