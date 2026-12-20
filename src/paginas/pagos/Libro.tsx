import { Navigate, useSearchParams } from 'react-router'
import { BookOpen, X } from 'lucide-react'
import { useAuth } from '../../auth/AuthProvider'
import { P } from '../../auth/permisos'
import { Cabecera } from '../../componentes/Cabecera'
import { Aviso, Boton, Cargando, Tarjeta } from '../../componentes/ui'
import { useCategorias, useCuentas, useLibro, type FiltroLibro, type TipoMovimiento } from './api'
import { FilaMovimiento } from './comun'

const FILTROS: { clave: string; texto: string; filtro: Partial<FiltroLibro> }[] = [
  { clave: '', texto: 'Todo', filtro: {} },
  { clave: 'PENDIENTE', texto: 'Por revisar', filtro: { estado: 'PENDIENTE' } },
  { clave: 'GASTO', texto: 'Gastos', filtro: { tipo: 'GASTO' } },
  { clave: 'INGRESO', texto: 'Ingresos', filtro: { tipo: 'INGRESO' } },
  { clave: 'COBRO', texto: 'Cobros', filtro: { tipo: 'COBRO' } },
  { clave: 'CARGO', texto: 'Cargos', filtro: { tipo: 'CARGO' } },
  { clave: 'ABONO', texto: 'Abonos', filtro: { tipo: 'ABONO' } },
  { clave: 'GASTO_SOCIO', texto: 'Gastos de socios', filtro: { tipo: 'GASTO_SOCIO' } },
  { clave: 'TRASPASO', texto: 'Traspasos', filtro: { tipo: 'TRASPASO' } },
]

/** Libro de movimientos con filtros por tipo, cuenta, categoría y año (en la URL, para poder enlazarlos). */
export function Libro() {
  const { tiene } = useAuth()
  const [params, setParams] = useSearchParams()
  const { data: cuentas } = useCuentas()
  const { data: categorias } = useCategorias()

  const clave = params.get('estado') ?? params.get('tipo') ?? ''
  const cuentaId = Number(params.get('cuentaId')) || undefined
  const categoriaId = Number(params.get('categoriaId')) || undefined
  const anio = Number(params.get('anio')) || undefined
  const anulados = params.get('anulados') === '1'
  const filtro: FiltroLibro = {
    ...FILTROS.find((f) => f.clave === clave)?.filtro,
    cuentaId,
    categoriaId,
    desde: anio ? `${anio}-01-01` : undefined,
    hasta: anio ? `${anio}-12-31` : undefined,
    anulados: anulados || undefined,
  }
  const libro = useLibro(filtro, tiene(P.PAGOS_LISTAR))

  if (!tiene(P.PAGOS_LISTAR)) return <Navigate to="/pagos" replace />

  function cambiar(cambios: Record<string, string | undefined>) {
    const nuevos = new URLSearchParams(params)
    Object.entries(cambios).forEach(([k, v]) => (v ? nuevos.set(k, v) : nuevos.delete(k)))
    setParams(nuevos, { replace: true })
  }

  const elegirFiltro = (c: string) =>
    cambiar({ estado: c === 'PENDIENTE' ? c : undefined, tipo: c && c !== 'PENDIENTE' ? (c as TipoMovimiento) : undefined })

  const pastillas = [
    cuentaId && { texto: cuentas?.find((c) => c.id === cuentaId)?.nombre ?? 'Cuenta', quitar: () => cambiar({ cuentaId: undefined }) },
    categoriaId && { texto: categorias?.find((c) => c.id === categoriaId)?.nombre ?? 'Categoría', quitar: () => cambiar({ categoriaId: undefined }) },
    anio && { texto: String(anio), quitar: () => cambiar({ anio: undefined }) },
  ].filter(Boolean) as { texto: string; quitar: () => void }[]

  return (
    <>
      <Cabecera titulo="Libro" volver />
      <main className="mx-auto max-w-lg space-y-4 pb-8">
        <div className="flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
          {FILTROS.map((f) => (
            <button key={f.clave} type="button" onClick={() => elegirFiltro(f.clave)} aria-pressed={clave === f.clave}
              className={`h-10 shrink-0 rounded-full px-4 text-[14px] font-semibold
                ${clave === f.clave ? 'bg-tinta-900 text-papel-50' : 'bg-papel-50 text-tinta-700 ring-1 ring-tinta-900/10'}`}>
              {f.texto}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 px-5">
          {pastillas.map((p) => (
            <button key={p.texto} type="button" onClick={p.quitar}
              className="flex h-8 items-center gap-1 rounded-full bg-azafran-200/70 pr-2 pl-3 text-[13px] font-semibold">
              {p.texto} <X className="size-3.5" aria-label="Quitar filtro" />
            </button>
          ))}
          <label className="ml-auto flex items-center gap-2 text-[13px] font-semibold text-tinta-500">
            <input type="checkbox" checked={anulados} onChange={(e) => cambiar({ anulados: e.target.checked ? '1' : undefined })}
              className="size-4 accent-tinta-900" />
            Ver anulados
          </label>
        </div>

        <div className="px-5">
          {libro.isLoading ? (
            <Cargando />
          ) : libro.isError ? (
            <Aviso>No se ha podido cargar el libro.</Aviso>
          ) : !libro.data?.length ? (
            <Tarjeta className="p-6 text-center">
              <BookOpen className="mx-auto size-8 text-tinta-300" aria-hidden />
              <p className="mt-3 font-semibold">Nada por aquí</p>
              <p className="mt-1 text-[15px] text-tinta-500">No hay movimientos con estos filtros.</p>
            </Tarjeta>
          ) : (
            <>
              <Tarjeta className="divide-y divide-tinta-900/6 overflow-hidden">
                {libro.data.map((m) => (
                  <FilaMovimiento key={m.id} m={m} vista="libro" a={`/pagos/movimientos/${m.id}`} />
                ))}
              </Tarjeta>
              {libro.hasNextPage && (
                <Boton variante="fantasma" bloque className="mt-2" cargando={libro.isFetchingNextPage} onClick={() => libro.fetchNextPage()}>
                  Ver más
                </Boton>
              )}
            </>
          )}
        </div>
      </main>
    </>
  )
}
