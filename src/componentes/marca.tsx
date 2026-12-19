import { useId } from 'react'

/** Logo caligráfico. Se pinta con `currentColor` (máscara sobre el SVG original) para usarlo en claro u oscuro. */
export function Logo({ className = '' }: { className?: string }) {
  return (
    <span
      role="img"
      aria-label="Aljawas"
      className={`inline-block bg-current aspect-[300/167] ${className}`}
      style={{
        maskImage: 'url(/aljawas-logo.svg)',
        WebkitMaskImage: 'url(/aljawas-logo.svg)',
        maskSize: 'contain',
        WebkitMaskSize: 'contain',
        maskRepeat: 'no-repeat',
        WebkitMaskRepeat: 'no-repeat',
        maskPosition: 'center',
        WebkitMaskPosition: 'center',
      }}
    />
  )
}

/** Estrella de ocho puntas (dos cuadrados girados 45°), base del motivo geométrico. */
function Estrella({ x, y, r }: { x: number; y: number; r: number }) {
  const cuadrado = (giro: number) =>
    Array.from({ length: 4 }, (_, i) => {
      const a = ((giro + i * 90) * Math.PI) / 180
      return `${x + r * Math.cos(a)},${y + r * Math.sin(a)}`
    }).join(' ')
  return (
    <>
      <polygon points={cuadrado(0)} />
      <polygon points={cuadrado(45)} />
    </>
  )
}

/**
 * Celosía de estrellas de ocho puntas. Se coloca de fondo (absolute) en zonas oscuras;
 * el color sale de `currentColor` y la intensidad, de la opacidad del contenedor.
 */
export function Patron({ className = '', tamano = 56 }: { className?: string; tamano?: number }) {
  const id = useId()
  const t = tamano
  return (
    <svg aria-hidden className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}>
      <defs>
        <pattern id={id} width={t} height={t} patternUnits="userSpaceOnUse">
          <g fill="none" stroke="currentColor" strokeWidth={1}>
            <Estrella x={t / 2} y={t / 2} r={t * 0.3} />
            <Estrella x={0} y={0} r={t * 0.14} />
            <Estrella x={t} y={0} r={t * 0.14} />
            <Estrella x={0} y={t} r={t * 0.14} />
            <Estrella x={t} y={t} r={t * 0.14} />
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  )
}

/** Separador ornamental: línea con estrella central. */
export function Ornamento({ className = '' }: { className?: string }) {
  return (
    <div aria-hidden className={`flex items-center gap-3 ${className}`}>
      <span className="h-px flex-1 bg-current opacity-25" />
      <svg width="14" height="14" viewBox="-7 -7 14 14" className="opacity-70">
        <g fill="currentColor">
          <Estrella x={0} y={0} r={6} />
        </g>
      </svg>
      <span className="h-px flex-1 bg-current opacity-25" />
    </div>
  )
}
