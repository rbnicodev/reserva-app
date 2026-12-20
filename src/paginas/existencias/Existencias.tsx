import { useState } from 'react'
import { Link } from 'react-router'
import { Minus, Plus, Search, Settings2, Undo2 } from 'lucide-react'
import { ErrorApi } from '../../api/cliente'
import { useAuth } from '../../auth/AuthProvider'
import { P } from '../../auth/permisos'
import { Cabecera } from '../../componentes/Cabecera'
import { Hoja } from '../../componentes/Hoja'
import { Aviso, Boton, Cargando, Tarjeta } from '../../componentes/ui'
import { euros } from '../../lib/dinero'
import { Seccion } from '../pagos/comun'
import {
  unidades, useApuntarExistencias, useDeshacerExistencias, useMovimientosInventario, useProductos,
  type MovimientoInventario, type Producto,
} from './api'

type Accion = 'consumir' | 'reponer'

/**
 * Existencias del local para cualquier socio: apunta lo que gasta (si tiene precio, se le carga) y lo que repone
 * (se le quita lo que debía de ese producto; lo de más solo suma existencias).
 */
export function Existencias() {
  const { tiene } = useAuth()
  const gestiona = tiene(P.INVENTARIO_GESTIONAR)
  const { data: productos, isLoading, isError, refetch } = useProductos()
  const [busqueda, setBusqueda] = useState('')
  const [abierto, setAbierto] = useState<{ producto: Producto; accion: Accion }>()
  const [hecho, setHecho] = useState<string>()

  const texto = busqueda.trim().toLowerCase()
  const lista = (productos ?? []).filter((p) => !texto
    || p.nombre?.toLowerCase().includes(texto) || p.grupo?.toLowerCase().includes(texto))
  const grupos = new Map<string, Producto[]>()
  for (const p of lista) grupos.set(p.grupo ?? 'Otros', [...(grupos.get(p.grupo ?? 'Otros') ?? []), p])
  const pendientes = (productos ?? []).filter((p) => (p.miPendiente ?? 0) > 0)
  const deuda = pendientes.reduce((t, p) => t + (p.miDeuda ?? 0), 0)

  return (
    <>
      <Cabecera
        titulo="Existencias"
        accion={gestiona && (
          <Link to="/existencias/gestion" className="-mr-1 flex min-h-11 items-center gap-1.5 rounded-full bg-tinta-900/6 px-3.5 text-[14px] font-semibold active:bg-tinta-900/10">
            <Settings2 className="size-4" aria-hidden /> Gestionar
          </Link>
        )}
      />
      <main className="mx-auto max-w-lg space-y-5 px-5 pb-8">
        {hecho && <Aviso tipo="exito">{hecho}</Aviso>}

        {pendientes.length > 0 && (
          <Tarjeta className="overflow-hidden">
            <div className="bg-alhena-50 px-4 py-3">
              <p className="text-[13px] font-semibold text-alhena-700">Te falta por reponer</p>
              <p className="font-display text-[26px] leading-tight font-semibold tabular-nums">{euros(deuda)}</p>
              <p className="text-[13px] text-tinta-600">Está en tu cuenta. Si lo repones, se te quita.</p>
            </div>
            <ul className="divide-y divide-tinta-900/6">
              {pendientes.map((p) => (
                <li key={p.id} className="flex min-h-14 items-center gap-3 px-4 py-2">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{p.nombre}</span>
                    <span className="text-[13px] text-tinta-500 tabular-nums">
                      {unidades(p.miPendiente ?? 0, p.unidad)} · {euros(p.miDeuda)}
                    </span>
                  </span>
                  <button type="button" onClick={() => { setHecho(undefined); setAbierto({ producto: p, accion: 'reponer' }) }}
                    className="h-10 shrink-0 rounded-full bg-tinta-900 px-4 text-[14px] font-semibold text-papel-50 active:bg-tinta-800">
                    Reponer
                  </button>
                </li>
              ))}
            </ul>
          </Tarjeta>
        )}

        <div className="relative">
          <Search className="pointer-events-none absolute inset-y-0 left-4 my-auto size-5 text-tinta-400" aria-hidden />
          <input type="search" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} placeholder="Buscar producto"
            aria-label="Buscar producto"
            className="block h-12 w-full rounded-2xl border-0 bg-papel-50 pr-4 pl-12 ring-1 ring-tinta-900/12 ring-inset
              focus:ring-2 focus:ring-azafran-500 focus:outline-none" />
        </div>

        {isLoading ? (
          <Cargando />
        ) : isError ? (
          <Aviso>No se han podido cargar las existencias. <button type="button" className="underline" onClick={() => refetch()}>Reintentar</button></Aviso>
        ) : !productos?.length ? (
          <div className="px-1 text-tinta-500">
            <p className="font-semibold text-tinta-700">Aún no hay productos</p>
            <p>{gestiona ? 'Añádelos desde «Gestionar».' : 'Cuando la junta los añada, aparecerán aquí.'}</p>
          </div>
        ) : !lista.length ? (
          <p className="px-1 text-tinta-500">Ningún producto con ese nombre.</p>
        ) : (
          [...grupos].map(([grupo, ps]) => (
            <Seccion key={grupo} titulo={grupo}>
              <Tarjeta className="divide-y divide-tinta-900/6 overflow-hidden">
                {ps.map((p) => (
                  <FilaProducto key={p.id} p={p} alElegir={(accion) => { setHecho(undefined); setAbierto({ producto: p, accion }) }} />
                ))}
              </Tarjeta>
            </Seccion>
          ))
        )}

        <MisUltimos />
      </main>

      {abierto && (
        <HojaApuntar producto={abierto.producto} accionInicial={abierto.accion} alCerrar={() => setAbierto(undefined)}
          alTerminar={(mensaje) => { setAbierto(undefined); setHecho(mensaje) }} />
      )}
    </>
  )
}

function FilaProducto({ p, alElegir }: { p: Producto; alElegir: (accion: Accion) => void }) {
  return (
    <button type="button" onClick={() => alElegir('consumir')} aria-label={`${p.nombre}: apuntar lo que gastas o repones`}
      className="flex min-h-16 w-full items-center gap-3 px-4 py-2 text-left active:bg-tinta-900/5">
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{p.nombre}</span>
        <span className="block truncate text-[13px] text-tinta-500 tabular-nums">
          {p.precio ? `${euros(p.precio)} / ${p.unidad}` : p.unidad}
          {(p.miPendiente ?? 0) > 0 && <span className="font-semibold text-alhena-600"> · debes {p.miPendiente}</span>}
        </span>
      </span>
      <span className="text-right">
        <span className={`block font-display text-[22px] leading-none font-semibold tabular-nums ${p.bajoMinimo ? 'text-alhena-600' : ''}`}>
          {p.stock}
        </span>
        <span className={`text-[11px] ${p.bajoMinimo ? 'font-semibold text-alhena-600' : 'text-tinta-500'}`}>
          {p.bajoMinimo ? 'quedan pocas' : 'hay'}
        </span>
      </span>
    </button>
  )
}

/** Hoja para apuntar cuánto se gasta o se repone de un producto, con lo que supone para la cuenta del socio. */
function HojaApuntar({ producto: p, accionInicial, alCerrar, alTerminar }: {
  producto: Producto
  accionInicial: Accion
  alCerrar: () => void
  alTerminar: (mensaje: string) => void
}) {
  const apuntar = useApuntarExistencias()
  const [accion, setAccion] = useState<Accion>(accionInicial)
  const pendiente = p.miPendiente ?? 0
  const [cantidad, setCantidad] = useState(accionInicial === 'reponer' && pendiente > 0 ? pendiente : 1)

  const precio = p.precio ?? 0
  const cubre = accion === 'reponer' ? Math.min(cantidad, pendiente) : 0
  const deMas = accion === 'reponer' ? cantidad - cubre : 0
  // Lo que se quita es lo cargado a precio de entonces: la parte proporcional de lo que debe de este producto
  const seQuita = pendiente ? ((p.miDeuda ?? 0) * cubre) / pendiente : 0

  function enviar() {
    apuntar.mutate({ productoId: p.id!, accion, cantidad }, {
      onSuccess: () => alTerminar(accion === 'consumir'
        ? `Apuntado: has gastado ${cantidad} × ${p.nombre}.`
        : `Apuntado: has repuesto ${cantidad} × ${p.nombre}.`),
    })
  }

  return (
    <Hoja abierta alCerrar={alCerrar} titulo={p.nombre ?? 'Producto'}>
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-1 rounded-2xl bg-tinta-900/6 p-1" role="radiogroup" aria-label="Qué apuntas">
          {([['consumir', 'He gastado'], ['reponer', 'He repuesto']] as const).map(([clave, texto]) => (
            <button key={clave} type="button" role="radio" aria-checked={accion === clave} onClick={() => setAccion(clave)}
              className={`h-11 rounded-xl text-[15px] font-semibold ${accion === clave ? 'bg-papel-50 shadow-sm' : 'text-tinta-600'}`}>
              {texto}
            </button>
          ))}
        </div>

        <Contador valor={cantidad} alCambiar={setCantidad} unidad={p.unidad} />

        <div className="rounded-2xl bg-papel-200/60 px-4 py-3 text-[15px] leading-snug">
          {accion === 'consumir' ? (
            precio ? (
              <p>Se te apuntan <strong className="tabular-nums">{euros(precio * cantidad)}</strong> en tu cuenta. Si lo repones, se te quitan.</p>
            ) : (
              <p>Solo se descuenta de las existencias: este producto no tiene precio.</p>
            )
          ) : pendiente === 0 ? (
            <p>No tienes nada pendiente de este producto: solo suma a las existencias.</p>
          ) : (
            <p>
              Se te quitan <strong className="tabular-nums">{euros(seQuita)}</strong> de lo que debes
              {deMas > 0 && <>. {unidades(deMas, p.unidad)} de más solo {deMas === 1 ? 'suma' : 'suman'} a las existencias</>}.
            </p>
          )}
        </div>

        {apuntar.error && <Aviso>{apuntar.error instanceof ErrorApi ? apuntar.error.message : 'No se ha podido apuntar.'}</Aviso>}
        <Boton bloque cargando={apuntar.isPending} onClick={enviar}>
          {accion === 'consumir' ? `He gastado ${unidades(cantidad, p.unidad)}` : `He repuesto ${unidades(cantidad, p.unidad)}`}
        </Boton>
      </div>
    </Hoja>
  )
}

export function Contador({ valor, alCambiar, unidad, minimo = 1 }: {
  valor: number
  alCambiar: (n: number) => void
  unidad?: string
  minimo?: number
}) {
  return (
    <div className="flex items-center justify-center gap-5">
      <button type="button" aria-label="Uno menos" disabled={valor <= minimo} onClick={() => alCambiar(valor - 1)}
        className="grid size-14 place-items-center rounded-full bg-papel-50 ring-1 ring-tinta-900/12 active:bg-tinta-900/5 disabled:opacity-30">
        <Minus className="size-5" aria-hidden />
      </button>
      <div className="min-w-24 text-center">
        <input inputMode="numeric" aria-label="Cantidad" value={valor} onFocus={(e) => e.target.select()}
          onChange={(e) => alCambiar(Math.max(minimo, Math.min(1000, Number(e.target.value.replace(/\D/g, '')) || minimo)))}
          className="block w-24 bg-transparent text-center font-display text-[40px] leading-none font-semibold tabular-nums focus:outline-none" />
        {unidad && <span className="text-[13px] text-tinta-500">{unidades(valor, unidad).replace(/^\d+ /, '')}</span>}
      </div>
      <button type="button" aria-label="Uno más" disabled={valor >= 1000} onClick={() => alCambiar(valor + 1)}
        className="grid size-14 place-items-center rounded-full bg-papel-50 ring-1 ring-tinta-900/12 active:bg-tinta-900/5 disabled:opacity-30">
        <Plus className="size-5" aria-hidden />
      </button>
    </div>
  )
}

/** Lo último que ha apuntado el socio, para deshacerlo si se equivocó (24 horas). */
function MisUltimos() {
  const { data } = useMovimientosInventario({ pageSize: 8 })
  if (!data?.length) return null
  return (
    <Seccion titulo="Lo último que has apuntado">
      <Tarjeta className="divide-y divide-tinta-900/6 overflow-hidden">
        {data.map((m) => <FilaHistorial key={m.id} m={m} />)}
      </Tarjeta>
    </Seccion>
  )
}

const VERBOS: Record<string, string> = { CONSUMO: 'Gastado', REPOSICION: 'Repuesto', COMPRA: 'Compra', RECUENTO: 'Recuento' }

/** Fila del historial; con {@code conSocio}, dice también de quién es (vista de gestión). */
export function FilaHistorial({ m, conSocio }: { m: MovimientoInventario; conSocio?: boolean }) {
  const deshacer = useDeshacerExistencias()
  const [confirmar, setConfirmar] = useState(false)
  const cuando = m.fecha ? new Date(m.fecha).toLocaleString('es-ES', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''
  const cantidad = String(m.cantidad)
  // Un consumo ya repuesto en parte no se deshace: antes hay que deshacer la reposición
  const puedeDeshacer = m.deshacible && !(m.tipo === 'CONSUMO' && m.precioUnitario && (m.pendiente ?? 0) < (m.cantidad ?? 0))
  const iniciales = m.tipo === 'RECUENTO' && m.nota === 'Existencias iniciales'
  const detalle = m.tipo === 'CONSUMO' && m.precioUnitario
    ? (m.pendiente ? `${euros(m.importePendiente)} sin reponer` : 'Repuesto')
    : m.tipo === 'REPOSICION' && (m.cantidad ?? 0) > (m.cubiertas ?? 0)
      ? (m.cubiertas ? `${m.cubiertas} quitan deuda, ${(m.cantidad ?? 0) - (m.cubiertas ?? 0)} de más` : 'De más: solo existencias')
      : m.tipo === 'RECUENTO' && !iniciales ? `${(m.variacion ?? 0) > 0 ? '+' : ''}${m.variacion} sobre lo apuntado` : undefined
  return (
    <div className={`px-4 py-3 ${m.anulado ? 'opacity-55' : ''}`}>
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className={`truncate font-semibold ${m.anulado ? 'line-through' : ''}`}>
            {VERBOS[m.tipo ?? ''] ?? m.tipo} · {m.tipo === 'RECUENTO' ? `${m.productoNombre}: ${cantidad}` : `${m.cantidad} × ${m.productoNombre}`}
          </p>
          <p className="truncate text-[13px] text-tinta-500">
            {[conSocio ? (m.usuarioNombre ?? m.registradoPorNombre) : undefined, cuando, m.anulado ? 'Deshecho' : detalle, m.nota]
              .filter(Boolean).join(' · ')}
          </p>
        </div>
        {puedeDeshacer && !confirmar && (
          <button type="button" onClick={() => setConfirmar(true)}
            className="flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3 text-[14px] font-semibold text-tinta-700 ring-1 ring-tinta-900/12 active:bg-tinta-900/5">
            <Undo2 className="size-4" aria-hidden /> Deshacer
          </button>
        )}
      </div>
      {confirmar && (
        <div className="mt-2 flex items-center gap-2">
          <span className="flex-1 text-[14px]">¿Deshacerlo?</span>
          <button type="button" disabled={deshacer.isPending} onClick={() => deshacer.mutate(m.id!, { onSuccess: () => setConfirmar(false) })}
            className="h-10 rounded-full bg-alhena-600 px-4 text-[14px] font-semibold text-papel-50 disabled:opacity-40">
            {deshacer.isPending ? 'Deshaciendo…' : 'Sí, deshacer'}
          </button>
          <button type="button" onClick={() => setConfirmar(false)} className="h-10 px-2 text-[14px] font-semibold text-tinta-500">No</button>
        </div>
      )}
      {deshacer.error && <p className="mt-1 text-[13px] font-semibold text-alhena-600">{(deshacer.error as ErrorApi).message}</p>}
    </div>
  )
}
