import type { UseQueryResult } from '@tanstack/react-query'
import { Aviso, Boton, Cargando } from '../../componentes/ui'
import { Etiqueta } from '../pagos/comun'
import type { UsoLocal } from './api'

export const plural = (n: number, uno: string, varios: string) => `${n.toLocaleString('es-ES')} ${n === 1 ? uno : varios}`

/** 1536000 → "1,5 MB" (con espacio duro: no se parte en dos líneas) */
export function tamano(bytes = 0): string {
  if (bytes < 1024 * 1024) return `${Math.ceil(bytes / 1024)}\u00a0KB`
  const mb = bytes / 1024 / 1024
  return mb < 1024
    ? `${mb.toLocaleString('es-ES', { maximumFractionDigits: mb < 10 ? 1 : 0 })}\u00a0MB`
    : `${(mb / 1024).toLocaleString('es-ES', { maximumFractionDigits: 1 })}\u00a0GB`
}

export function EstadoLocal({ local }: { local: UsoLocal }) {
  if (!local.activo) return <Etiqueta>Desactivado</Etiqueta>
  if (local.administrador === 'SIN_ADMINISTRADOR') return <Etiqueta tono="bg-alhena-50 text-alhena-600">Sin admin.</Etiqueta>
  if (local.administrador === 'PENDIENTE') return <Etiqueta tono="bg-azafran-200 text-azafran-700">Invitado</Etiqueta>
  return null
}

/** Mientras no hay datos: la espera o el error con su botón de reintentar. */
export function SinDatos({ consulta }: { consulta: Pick<UseQueryResult, 'error' | 'refetch' | 'isFetching'> }) {
  if (!consulta.error) return <Cargando />
  return (
    <div className="mx-auto max-w-lg space-y-4 px-5">
      <Aviso>{consulta.error.message}</Aviso>
      <Boton variante="secundario" bloque cargando={consulta.isFetching} onClick={() => void consulta.refetch()}>Reintentar</Boton>
    </div>
  )
}
