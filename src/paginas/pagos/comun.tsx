import { useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import {
  ArrowDownLeft, ArrowLeftRight, BadgeMinus, ChevronDown, ArrowUpRight, Camera, FileText, HandCoins, Loader2, Paperclip, Receipt, ShoppingBag,
  Undo2, X, type LucideIcon,
} from 'lucide-react'
import { ErrorApi } from '../../api/cliente'
import { euros } from '../../lib/dinero'
import { deDia, diaSemanaCorto, mesCorto } from '../../lib/fechas'
import { subirJustificante, useArchivo, type Movimiento, type TipoMovimiento } from './api'

export const TIPOS: Record<TipoMovimiento, { nombre: string; icono: LucideIcon; tono: string }> = {
  INGRESO: { nombre: 'Ingreso', icono: ArrowDownLeft, tono: 'bg-oliva-50 text-oliva-600' },
  GASTO: { nombre: 'Gasto', icono: ArrowUpRight, tono: 'bg-alhena-50 text-alhena-600' },
  TRASPASO: { nombre: 'Traspaso', icono: ArrowLeftRight, tono: 'bg-papel-200 text-tinta-700' },
  CARGO: { nombre: 'Cargo a socio', icono: Receipt, tono: 'bg-azafran-200/70 text-azafran-700' },
  ABONO: { nombre: 'Abono a socio', icono: BadgeMinus, tono: 'bg-oliva-50 text-oliva-600' },
  COBRO: { nombre: 'Cobro a socio', icono: HandCoins, tono: 'bg-oliva-50 text-oliva-600' },
  GASTO_SOCIO: { nombre: 'Gasto de socio', icono: ShoppingBag, tono: 'bg-alhena-50 text-alhena-600' },
  PAGO_SOCIO: { nombre: 'Devolución a socio', icono: Undo2, tono: 'bg-papel-200 text-tinta-700' },
}

export const tipoDe = (m: Movimiento) => TIPOS[(m.tipo ?? 'INGRESO') as TipoMovimiento]

/** "12 dic" a partir de AAAA-MM-DD; con el año si no es el actual ("2 ago 2027"). */
export function fechaCorta(dia?: string): string {
  if (!dia) return ''
  const fecha = deDia(dia)
  const anio = fecha.getFullYear() === new Date().getFullYear() ? '' : ` ${fecha.getFullYear()}`
  return `${fecha.getDate()} ${mesCorto(dia)}${anio}`
}
export const fechaConDia = (dia?: string) => (dia ? `${diaSemanaCorto(dia)} ${fechaCorta(dia)}` : '')

/** 1234.5 → "+1.234,50 €" */
export function conSigno(valor: number): string {
  if (valor === 0) return euros(0)
  return `${valor > 0 ? '+' : '−'}${euros(Math.abs(valor))}`
}

/**
 * Cómo afecta al dinero de la asociación (para el libro): + entra, − sale; los traspasos y la deuda de socios no
 * cambian la caja (null).
 */
export function efectoCaja(m: Movimiento): number | null {
  const importe = m.importe ?? 0
  switch (m.tipo) {
    case 'INGRESO':
    case 'COBRO':
      return importe
    case 'GASTO':
    case 'PAGO_SOCIO':
      return -importe
    default:
      return null
  }
}

export function Etiqueta({ children, tono = 'bg-papel-200 text-tinta-700' }: { children: ReactNode; tono?: string }) {
  return (
    <span className={`inline-flex h-5 items-center rounded-full px-2 text-[11px] font-bold tracking-wide uppercase ${tono}`}>
      {children}
    </span>
  )
}

export function EstadoMovimiento({ m }: { m: Movimiento }) {
  if (m.anulado) return <Etiqueta tono="bg-tinta-900/8 text-tinta-500">Anulado</Etiqueta>
  if (m.estado === 'PENDIENTE') return <Etiqueta tono="bg-azafran-200 text-azafran-700">Pendiente</Etiqueta>
  if (m.estado === 'RECHAZADO') return <Etiqueta tono="bg-alhena-50 text-alhena-600">Rechazado</Etiqueta>
  return null
}

/**
 * Fila de movimiento. `vista` decide el importe: "socio" lo muestra como en un extracto del banco del socio
 * (lo que le cargan resta, lo que paga suma); "libro" como entra o sale el dinero de la asociación.
 */
export function FilaMovimiento({ m, vista, a }: { m: Movimiento; vista: 'socio' | 'libro'; a: string }) {
  const tipo = tipoDe(m)
  const Icono = tipo.icono
  const valor = vista === 'socio' ? (m.efectoSocio == null ? null : -m.efectoSocio) : efectoCaja(m)
  const tachado = m.anulado || m.estado === 'RECHAZADO'
  const detalle = vista === 'libro'
    ? [m.usuarioNombre, m.tipo === 'TRASPASO' ? `${m.cuentaNombre} → ${m.cuentaDestinoNombre}` : m.cuentaNombre ?? m.categoriaNombre]
    : [m.categoriaNombre ?? tipo.nombre]
  return (
    <Link to={a} className="flex min-h-16 items-center gap-3.5 px-4 py-3 active:bg-tinta-900/4">
      <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${tipo.tono} ${tachado ? 'opacity-40' : ''}`}>
        <Icono className="size-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className={`flex items-center gap-1.5 ${tachado ? 'text-tinta-400' : ''}`}>
          <span className="truncate font-semibold">{m.concepto}</span>
          {m.adjuntoId && <Paperclip className="size-3.5 shrink-0 text-tinta-400" aria-label="Con justificante" />}
        </span>
        <span className="flex items-center gap-1.5 text-[13px] text-tinta-500">
          <span className="shrink-0">{fechaCorta(m.fecha)}</span>
          <span className="truncate">· {detalle.filter(Boolean).join(' · ')}</span>
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1">
        <Importe valor={valor} importe={m.importe ?? 0} tachado={tachado} />
        <EstadoMovimiento m={m} />
      </span>
    </Link>
  )
}

function Importe({ valor, importe, tachado }: { valor: number | null; importe: number; tachado?: boolean }) {
  if (tachado || valor === null) {
    return <span className={`font-semibold tabular-nums ${tachado ? 'text-tinta-400 line-through' : 'text-tinta-700'}`}>{euros(importe)}</span>
  }
  return (
    <span className={`font-semibold tabular-nums ${valor > 0 ? 'text-oliva-600' : 'text-tinta-900'}`}>{conSigno(valor)}</span>
  )
}

/** Título de sección pequeño en mayúsculas, como en el resto de la app. */
export function Seccion({ titulo, accion, children }: { titulo: string; accion?: ReactNode; children: ReactNode }) {
  return (
    <section>
      <div className="mb-2 flex items-end justify-between px-1">
        <h2 className="font-sans text-[12px] font-bold tracking-[0.14em] text-tinta-500 uppercase">{titulo}</h2>
        {accion}
      </div>
      {children}
    </section>
  )
}

/** Selector de foto del ticket: abre la cámara en el móvil, sube al momento y muestra la miniatura. */
export function SubirJustificante({ adjuntoId, alCambiar }: { adjuntoId?: number; alCambiar: (id?: number) => void }) {
  const entrada = useRef<HTMLInputElement>(null)
  const [subiendo, setSubiendo] = useState(false)
  const [error, setError] = useState<string>()

  async function elegir(archivo?: File) {
    if (!archivo) return
    setSubiendo(true)
    setError(undefined)
    try {
      const subido = await subirJustificante(archivo)
      alCambiar(subido.id)
    } catch (e) {
      setError(e instanceof ErrorApi ? e.message : 'No se ha podido subir el archivo.')
    } finally {
      setSubiendo(false)
      if (entrada.current) entrada.current.value = ''
    }
  }

  return (
    <div>
      <span className="mb-1.5 block text-[13px] font-semibold text-tinta-700">Ticket o factura</span>
      <input
        ref={entrada}
        type="file"
        accept="image/*,application/pdf"
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => elegir(e.target.files?.[0])}
      />
      {adjuntoId ? (
        <div className="relative">
          <Miniatura id={adjuntoId} />
          <button
            type="button"
            onClick={() => alCambiar(undefined)}
            aria-label="Quitar el justificante"
            className="absolute top-2 right-2 grid size-9 place-items-center color-fijo rounded-full bg-tinta-900/70 text-papel-50 backdrop-blur"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => entrada.current?.click()}
          disabled={subiendo}
          className="flex h-28 w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed
            border-tinta-900/15 bg-papel-50 text-[14px] font-semibold text-tinta-600 active:bg-papel-200"
        >
          {subiendo ? <Loader2 className="size-6 animate-spin" aria-hidden /> : <Camera className="size-6" aria-hidden />}
          {subiendo ? 'Subiendo…' : 'Hacer foto o elegir archivo'}
        </button>
      )}
      {error && <p className="mt-1.5 text-[13px] text-alhena-600">{error}</p>}
    </div>
  )
}

/** Vista del justificante: la foto o un enlace para abrir el PDF. */
export function Miniatura({ id, grande }: { id: number; grande?: boolean }) {
  const { data, isLoading, isError } = useArchivo(id)
  if (isLoading) {
    return <div className={`grid place-items-center rounded-2xl bg-papel-200 ${grande ? 'h-64' : 'h-28'}`}><Loader2 className="size-6 animate-spin text-tinta-400" /></div>
  }
  if (isError || !data) {
    return <p className="rounded-2xl bg-papel-200 p-4 text-[14px] text-tinta-500">No se ha podido abrir el justificante.</p>
  }
  if (!data.tipo.startsWith('image/') || data.tipo === 'image/heic') {
    return (
      <a href={data.url} target="_blank" rel="noreferrer" className="flex min-h-14 items-center gap-3 rounded-2xl bg-papel-50 px-4 ring-1 ring-tinta-900/10">
        <FileText className="size-6 text-tinta-500" aria-hidden />
        <span className="font-semibold">Abrir el justificante</span>
      </a>
    )
  }
  return (
    <a href={data.url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-2xl bg-papel-200">
      <img src={data.url} alt="Justificante" className={`w-full object-cover ${grande ? 'max-h-[28rem] object-contain' : 'h-28'}`} />
    </a>
  )
}

const CAMPO = `block h-13 w-full rounded-2xl border-0 bg-papel-50 px-4 text-tinta-900 ring-1 ring-inset ring-tinta-900/12
  focus:outline-none focus:ring-2 focus:ring-azafran-500`

export function Selector({ etiqueta, valor, alCambiar, children, id }: {
  etiqueta: string
  valor: string | number | undefined
  alCambiar: (v: string) => void
  children: ReactNode
  id: string
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-semibold text-tinta-700">{etiqueta}</label>
      <div className="relative">
        <select id={id} value={valor ?? ''} onChange={(e) => alCambiar(e.target.value)} className={`${CAMPO} appearance-none pr-11`}>
          {children}
        </select>
        <ChevronDown className="pointer-events-none absolute inset-y-0 right-4 my-auto size-5 text-tinta-500" aria-hidden />
      </div>
    </div>
  )
}

/** Texto "12,50" ↔ número. Admite coma o punto y como mucho dos decimales. */
export const leerImporte = (texto: string) => {
  const n = Number(texto.replace(/\s/g, '').replace(',', '.'))
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : undefined
}
export const textoImporte = (n?: number) => (n ? String(n).replace('.', ',') : '')

export function CampoImporte({ valor, alCambiar, etiqueta = 'Importe', ayuda, id = 'importe' }: {
  id?: string
  valor: string
  alCambiar: (v: string) => void
  etiqueta?: string
  ayuda?: string
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-semibold text-tinta-700">{etiqueta}</label>
      <div className="relative">
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0,00"
          value={valor}
          onChange={(e) => alCambiar(e.target.value.replace(/[^\d.,]/g, ''))}
          className={`${CAMPO} h-16 pr-12 font-display text-[28px] font-semibold tabular-nums`}
        />
        <span className="pointer-events-none absolute inset-y-0 right-4 grid place-items-center text-[22px] font-semibold text-tinta-400">€</span>
      </div>
      {ayuda && <p className="mt-1.5 text-[13px] text-tinta-500">{ayuda}</p>}
    </div>
  )
}

export function AreaTexto({ etiqueta, valor, alCambiar, placeholder }: {
  etiqueta: string
  valor: string
  alCambiar: (v: string) => void
  placeholder?: string
}) {
  return (
    <div>
      <label htmlFor="notas" className="mb-1.5 block text-[13px] font-semibold text-tinta-700">{etiqueta}</label>
      <textarea id="notas" rows={3} value={valor} placeholder={placeholder} onChange={(e) => alCambiar(e.target.value)}
        className="block w-full resize-y rounded-2xl border-0 bg-papel-50 px-4 py-3 ring-1 ring-tinta-900/12 ring-inset
          placeholder:text-tinta-400 focus:ring-2 focus:ring-azafran-500 focus:outline-none" />
    </div>
  )
}

/** Barra fija sobre las pestañas con la acción principal del formulario. */
export function BarraAccion({ children }: { children: ReactNode }) {
  return (
    <div className="barra-accion fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 border-t border-tinta-900/8 bg-papel-50/95 backdrop-blur-xl">
      <div className="mx-auto flex max-w-lg gap-3 px-5 py-3">{children}</div>
    </div>
  )
}
