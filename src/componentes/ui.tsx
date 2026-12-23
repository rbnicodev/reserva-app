import { forwardRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react'
import { Link } from 'react-router'
import { AlertCircle, CheckCircle2, ChevronRight, Eye, EyeOff, Loader2 } from 'lucide-react'

type Variante = 'primario' | 'secundario' | 'fantasma' | 'peligro'

const VARIANTES: Record<Variante, string> = {
  primario:
    'bg-tinta-900 text-papel-50 shadow-[0_6px_16px_-8px_rgb(13_12_11/0.6)] active:bg-tinta-800 disabled:opacity-35 disabled:shadow-none',
  secundario: 'bg-papel-50 text-tinta-900 ring-1 ring-inset ring-tinta-900/12 active:bg-papel-200',
  fantasma: 'text-tinta-700 active:bg-tinta-900/5',
  peligro: 'bg-alhena-500 text-white active:bg-alhena-600',
}

interface PropsBoton extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante
  cargando?: boolean
  icono?: ReactNode
  bloque?: boolean
}

export function Boton({ variante = 'primario', cargando, icono, bloque, className = '', children, disabled, ...resto }: PropsBoton) {
  return (
    <button
      {...resto}
      disabled={disabled || cargando}
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-5 text-[15px] font-semibold
        tracking-tight transition-[transform,background-color] duration-150 active:scale-[0.98] disabled:cursor-not-allowed
        ${VARIANTES[variante]} ${bloque ? 'w-full' : ''} ${className}`}
    >
      {cargando ? <Loader2 className="size-5 animate-spin" aria-hidden /> : icono}
      {children}
    </button>
  )
}

interface PropsCampo extends InputHTMLAttributes<HTMLInputElement> {
  etiqueta: string
  ayuda?: string
  error?: string
}

export const Campo = forwardRef<HTMLInputElement, PropsCampo>(function Campo(
  { etiqueta, ayuda, error, type, id, className = '', ...resto },
  ref,
) {
  const [visible, setVisible] = useState(false)
  const esClave = type === 'password'
  const idCampo = id ?? resto.name
  return (
    <div className={className}>
      <label htmlFor={idCampo} className="mb-1.5 block text-[13px] font-semibold text-tinta-700">
        {etiqueta}
      </label>
      <div className="relative">
        <input
          ref={ref}
          id={idCampo}
          type={esClave && visible ? 'text' : type}
          aria-invalid={Boolean(error)}
          aria-describedby={error || ayuda ? `${idCampo}-nota` : undefined}
          className={`block h-13 w-full rounded-2xl border-0 bg-papel-50 px-4 text-tinta-900 ring-1 ring-inset
            placeholder:text-tinta-400 focus:outline-none focus:ring-2 ${esClave ? 'pr-12' : ''}
            ${error ? 'ring-alhena-500 focus:ring-alhena-500' : 'ring-tinta-900/12 focus:ring-azafran-500'}`}
          {...resto}
        />
        {esClave && (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            className="absolute inset-y-0 right-0 grid w-12 place-items-center text-tinta-500"
          >
            {visible ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
          </button>
        )}
      </div>
      {(error || ayuda) && (
        <p id={`${idCampo}-nota`} className={`mt-1.5 text-[13px] ${error ? 'text-alhena-600' : 'text-tinta-500'}`}>
          {error ?? ayuda}
        </p>
      )}
    </div>
  )
})

export function Aviso({ tipo = 'error', children }: { tipo?: 'error' | 'exito'; children: ReactNode }) {
  const error = tipo === 'error'
  const Icono = error ? AlertCircle : CheckCircle2
  return (
    <div
      role={error ? 'alert' : 'status'}
      className={`flex gap-3 rounded-2xl p-4 text-[14px] leading-snug animate-entrar
        ${error ? 'bg-alhena-50 text-alhena-600' : 'bg-oliva-50 text-oliva-600'}`}
    >
      <Icono className="mt-px size-5 shrink-0" aria-hidden />
      <div>{children}</div>
    </div>
  )
}

export function Tarjeta({ className = '', children }: { className?: string; children: ReactNode }) {
  return <div className={`rounded-3xl bg-papel-50 shadow-tarjeta ${className}`}>{children}</div>
}

/** Fila de lista navegable (48px mínimo de alto, toda la fila es pulsable). */
export function FilaEnlace({ a, icono, titulo, detalle }: { a: string; icono?: ReactNode; titulo: string; detalle?: string }) {
  return (
    <Link to={a} className="flex min-h-14 items-center gap-3.5 px-4 py-3 active:bg-tinta-900/4">
      {icono && <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-papel-200 text-tinta-800">{icono}</span>}
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{titulo}</span>
        {detalle && <span className="block truncate text-[13px] text-tinta-500">{detalle}</span>}
      </span>
      <ChevronRight className="size-5 text-tinta-400" aria-hidden />
    </Link>
  )
}

/** Fila con un interruptor de encendido. */
export function Interruptor({ titulo, ayuda, activo, disabled, alCambiar }: {
  titulo: string; ayuda?: string; activo: boolean; disabled?: boolean; alCambiar: (activo: boolean) => void
}) {
  return (
    <button type="button" role="switch" aria-checked={activo} disabled={disabled} onClick={() => alCambiar(!activo)}
      className="flex w-full items-center gap-3 px-4 py-3.5 text-left active:bg-tinta-900/4">
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{titulo}</span>
        {ayuda && <span className="block text-[13px] leading-snug text-tinta-500">{ayuda}</span>}
      </span>
      <span aria-hidden className={`h-8 w-13 shrink-0 rounded-full p-1 transition-colors ${activo ? 'bg-oliva-600' : 'bg-tinta-300'}`}>
        <span className={`color-fijo block size-6 rounded-full bg-papel-50 shadow-sm transition-transform ${activo ? 'translate-x-5' : ''}`} />
      </span>
    </button>
  )
}

export function Cargando({ texto = 'Cargando…' }: { texto?: string }) {
  return (
    <div role="status" className="grid place-items-center gap-3 py-16 text-tinta-500">
      <Loader2 className="size-7 animate-spin" aria-hidden />
      <span className="text-sm">{texto}</span>
    </div>
  )
}
