/**
 * Fechas de calendario como texto ISO (YYYY-MM-DD), igual que las LocalDate del backend.
 * Se trabaja en hora local para que "hoy" sea el día del usuario y no el de UTC.
 */
export type Dia = string

export function aDia(fecha: Date): Dia {
  const m = String(fecha.getMonth() + 1).padStart(2, '0')
  const d = String(fecha.getDate()).padStart(2, '0')
  return `${fecha.getFullYear()}-${m}-${d}`
}

export function deDia(dia: Dia): Date {
  const [a, m, d] = dia.split('-').map(Number)
  return new Date(a, m - 1, d)
}

export const hoy = (): Dia => aDia(new Date())

export function sumarDias(dia: Dia, n: number): Dia {
  const f = deDia(dia)
  f.setDate(f.getDate() + n)
  return aDia(f)
}

/** Primer día del mes (desplazado `n` meses). */
export function inicioDeMes(dia: Dia, n = 0): Dia {
  const f = deDia(dia)
  return aDia(new Date(f.getFullYear(), f.getMonth() + n, 1))
}

export function finDeMes(dia: Dia): Dia {
  const f = deDia(dia)
  return aDia(new Date(f.getFullYear(), f.getMonth() + 1, 0))
}

/** Celdas de la cuadrícula del mes empezando en lunes; null = hueco antes del día 1. */
export function celdasDelMes(mes: Dia): (Dia | null)[] {
  const primero = deDia(inicioDeMes(mes))
  const huecos = (primero.getDay() + 6) % 7
  const total = deDia(finDeMes(mes)).getDate()
  return [
    ...Array<null>(huecos).fill(null),
    ...Array.from({ length: total }, (_, i) => aDia(new Date(primero.getFullYear(), primero.getMonth(), i + 1))),
  ]
}

const fmtMes = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' })
const fmtLargo = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })
const fmtDiaSemana = new Intl.DateTimeFormat('es-ES', { weekday: 'short' })
const fmtMesCorto = new Intl.DateTimeFormat('es-ES', { month: 'short' })

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export const nombreMes = (dia: Dia) => capital(fmtMes.format(deDia(dia)))
export const fechaLarga = (dia: Dia) => capital(fmtLargo.format(deDia(dia)))
export const diaSemanaCorto = (dia: Dia) => fmtDiaSemana.format(deDia(dia)).replace('.', '')
export const mesCorto = (dia: Dia) => fmtMesCorto.format(deDia(dia)).replace('.', '')

/** "Hoy", "Mañana", "En 5 días"… para fechas futuras próximas. */
export function cuandoEs(dia: Dia): string | undefined {
  const dias = Math.round((deDia(dia).getTime() - deDia(hoy()).getTime()) / 86_400_000)
  if (dias === 0) return 'Hoy'
  if (dias === 1) return 'Mañana'
  if (dias > 1 && dias < 14) return `En ${dias} días`
  return undefined
}

const fmtHora = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' })
const fmtLimite = new Intl.DateTimeFormat('es-ES', { weekday: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })

/** "14:00" a partir de "14:00:00". */
export const hora = (h?: string) => (h ? h.slice(0, 5) : '')

/** Fecha y hora del backend (LocalDateTime sin zona) interpretada en hora local. */
export const deFechaHora = (iso: string) => new Date(iso)

export const horaDe = (iso: string) => fmtHora.format(deFechaHora(iso))
export const limiteCorto = (iso: string) => fmtLimite.format(deFechaHora(iso)).replace('.', '')

const fmtFechaHora = new Intl.DateTimeFormat('es-ES', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/** "jue, 24 dic, 18:00" */
export const fechaHoraCorta = (iso: string) => fmtFechaHora.format(deFechaHora(iso)).replaceAll('.', '')

const fmtFechaCorta = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' })

/** "hace 5 min", "hace 3 h", "ayer", "12 dic" para una marca de tiempo pasada. */
export function haceCuanto(iso: string): string {
  const fecha = deFechaHora(iso)
  const min = Math.round((Date.now() - fecha.getTime()) / 60_000)
  if (min < 1) return 'ahora'
  if (min < 60) return `hace ${min} min`
  if (min < 60 * 24 && aDia(fecha) === hoy()) return `hace ${Math.round(min / 60)} h`
  if (aDia(fecha) === sumarDias(hoy(), -1)) return 'ayer'
  return fmtFechaCorta.format(fecha).replace('.', '')
}
