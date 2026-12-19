const fmt = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' })
const fmtSinDecimales = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })

/** 18 → "18 €", 18.5 → "18,50 €". */
export function euros(valor?: number | null): string {
  if (valor === undefined || valor === null) return '—'
  return Number.isInteger(valor) ? fmtSinDecimales.format(valor) : fmt.format(valor)
}
