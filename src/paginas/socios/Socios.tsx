import { useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { Download, Search, UserPlus } from 'lucide-react'
import { useAuth } from '../../auth/AuthProvider'
import { P } from '../../auth/permisos'
import { Cabecera } from '../../componentes/Cabecera'
import { Aviso, Cargando, Tarjeta } from '../../componentes/ui'
import { Etiqueta } from '../pagos/comun'
import { useListaSocios, type Socio } from './api'
import { descargarLibroDeSocios } from './exportar'
import { Avatar } from './comun'

/** Libro de socios: activos o dados de baja, con búsqueda por nombre, número, email o teléfono. */
export function Socios() {
  const { tiene } = useAuth()
  const [params, setParams] = useSearchParams()
  const bajas = params.get('ver') === 'bajas'
  const gestiona = tiene(P.ADMIN_USUARIOS)
  const { data, isLoading, isError } = useListaSocios(bajas, gestiona)
  const [busqueda, setBusqueda] = useState('')
  const [exportando, setExportando] = useState(false)

  if (!gestiona) return <Navigate to="/" replace />

  const texto = busqueda.trim().toLowerCase()
  const lista = (data ?? []).filter((s) => !texto || [s.nombre, s.email, s.telefono, s.dni, String(s.numeroSocio ?? '')]
    .some((v) => v?.toLowerCase().includes(texto)))
  const sinAcceder = (data ?? []).filter((s) => s.accesoPendiente).length

  return (
    <>
      <Cabecera
        titulo="Socios"
        volver
        accion={tiene(P.USUARIOS_CREAR) && (
          <Link to="/usuarios/nuevo" className="mb-1 flex h-10 items-center gap-1.5 rounded-full bg-tinta-900 pr-4 pl-3 text-[14px] font-semibold text-papel-50 active:bg-tinta-800">
            <UserPlus className="size-[18px]" aria-hidden /> Alta
          </Link>
        )}
      />
      <main className="mx-auto max-w-lg space-y-4 px-5 pb-8">
        <div role="tablist" className="grid grid-cols-2 rounded-2xl bg-papel-200/70 p-1 text-[14px] font-semibold">
          {(['activos', 'bajas'] as const).map((v) => {
            const activa = (v === 'bajas') === bajas
            return (
              <button key={v} role="tab" aria-selected={activa} type="button"
                onClick={() => setParams(v === 'bajas' ? { ver: 'bajas' } : {}, { replace: true })}
                className={`h-10 rounded-xl ${activa ? 'bg-papel-50 shadow-tarjeta' : 'text-tinta-500'}`}>
                {v === 'activos' ? 'Socios' : 'Bajas'}
              </button>
            )
          })}
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute inset-y-0 left-4 my-auto size-5 text-tinta-400" aria-hidden />
          <input type="search" value={busqueda} onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Nombre, nº, teléfono o DNI" aria-label="Buscar socio"
            className="block h-12 w-full rounded-2xl border-0 bg-papel-50 pr-4 pl-12 ring-1 ring-tinta-900/12 ring-inset
              focus:ring-2 focus:ring-azafran-500 focus:outline-none" />
        </div>

        <div className="flex items-center justify-between px-1 text-[13px]">
          <span className="text-tinta-500">
            {data && (bajas ? `${data.length} ${data.length === 1 ? 'baja' : 'bajas'}` : `${data.length} ${data.length === 1 ? 'socio' : 'socios'}${sinAcceder ? ` · ${sinAcceder} sin entrar aún` : ''}`)}
          </span>
          {!bajas && (
            <button type="button" disabled={exportando} className="flex items-center gap-1 font-semibold text-azafran-700 disabled:opacity-50"
              onClick={async () => {
                setExportando(true)
                try { await descargarLibroDeSocios() } finally { setExportando(false) }
              }}>
              <Download className="size-4" aria-hidden /> Libro de socios
            </button>
          )}
        </div>

        {isLoading ? (
          <Cargando />
        ) : isError ? (
          <Aviso>No se han podido cargar los socios.</Aviso>
        ) : !lista.length ? (
          <p className="px-1 py-8 text-center text-tinta-500">
            {texto ? 'Nadie coincide con la búsqueda.' : bajas ? 'No hay socios dados de baja.' : 'Aún no hay socios.'}
          </p>
        ) : (
          <Tarjeta className="divide-y divide-tinta-900/6 overflow-hidden">
            {lista.map((s) => <FilaSocio key={s.id} s={s} />)}
          </Tarjeta>
        )}
      </main>
    </>
  )
}

function FilaSocio({ s }: { s: Socio }) {
  return (
    <Link to={`/usuarios/${s.id}`} className="flex min-h-16 items-center gap-3 px-4 py-3 active:bg-tinta-900/4">
      <Avatar nombre={s.nombre} numero={s.numeroSocio} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{s.nombre}</span>
        <span className="block truncate text-[13px] text-tinta-500">{s.perfilNombre ?? 'Sin perfil'}</span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1">
        {s.activo === false && s.fechaBaja && <Etiqueta>Baja {fechaCorta(s.fechaBaja)}</Etiqueta>}
        {s.activo !== false && s.accesoPendiente && <Etiqueta tono="bg-azafran-200 text-azafran-700">Sin entrar</Etiqueta>}
        {(s.bloqueado || s.bloqueadoHasta) && <Etiqueta tono="bg-alhena-50 text-alhena-600">Bloqueado</Etiqueta>}
      </span>
    </Link>
  )
}

const fmt = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: '2-digit' })
const fechaCorta = (dia: string) => fmt.format(new Date(`${dia}T12:00:00`)).replace('.', '')
