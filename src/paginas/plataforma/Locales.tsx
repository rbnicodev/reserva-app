import { Link } from 'react-router'
import { ChevronRight, Plus } from 'lucide-react'
import { Cabecera } from '../../componentes/Cabecera'
import { Tarjeta } from '../../componentes/ui'
import { Seccion } from '../pagos/comun'
import { useResumen, type UsoLocal } from './api'
import { EstadoLocal, plural, SinDatos, tamano } from './comun'

export function Locales() {
  const consulta = useResumen()
  const locales = consulta.data?.locales
  const activos = locales?.filter((l) => l.activo) ?? []
  const cerrados = locales?.filter((l) => !l.activo) ?? []

  return (
    <>
      <Cabecera titulo="Locales" accion={
        <Link to="/plataforma/locales/nuevo"
          className="flex h-11 items-center gap-1.5 rounded-full bg-tinta-900 pr-4 pl-3 text-[14px] font-semibold text-papel-50 active:bg-tinta-800">
          <Plus className="size-4" aria-hidden /> Nuevo
        </Link>
      } />
      {!locales ? <SinDatos consulta={consulta} /> : (
        <main className="mx-auto max-w-lg space-y-6 px-5 pb-8">
          {activos.length > 0 ? (
            <Tarjeta className="divide-y divide-tinta-900/6 overflow-hidden">
              {activos.map((l) => <FilaLocal key={l.localId} local={l} />)}
            </Tarjeta>
          ) : <p className="py-10 text-center text-tinta-500">No hay ningún local activo.</p>}
          {cerrados.length > 0 && (
            <Seccion titulo="Desactivados">
              <Tarjeta className="divide-y divide-tinta-900/6 overflow-hidden">
                {cerrados.map((l) => <FilaLocal key={l.localId} local={l} />)}
              </Tarjeta>
            </Seccion>
          )}
        </main>
      )}
    </>
  )
}

export function FilaLocal({ local }: { local: UsoLocal }) {
  return (
    <Link to={`/plataforma/locales/${local.localId}`} className="flex min-h-16 items-center gap-3 px-4 py-3 active:bg-tinta-900/4">
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{local.nombre}</span>
        <span className="block truncate text-[13px] text-tinta-500">
          {plural(local.socios ?? 0, 'socio', 'socios')} · {tamano(local.bytesAdjuntos)}
        </span>
      </span>
      <EstadoLocal local={local} />
      <ChevronRight className="size-5 shrink-0 text-tinta-400" aria-hidden />
    </Link>
  )
}
