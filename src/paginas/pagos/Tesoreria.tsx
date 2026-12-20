import { useState } from 'react'
import { Link, Navigate } from 'react-router'
import { BellRing, BookOpen, HandCoins, ChevronLeft, ChevronRight, Clock, FileDown, Plus, Settings2, UsersRound, Wallet } from 'lucide-react'
import { useAuth } from '../../auth/AuthProvider'
import { P } from '../../auth/permisos'
import { Cabecera } from '../../componentes/Cabecera'
import { Patron } from '../../componentes/marca'
import { Aviso, Cargando, FilaEnlace, Tarjeta } from '../../componentes/ui'
import { euros } from '../../lib/dinero'
import { enviarAvisoDeudas, useAvisoDeudas, useResumen, type Resumen } from './api'
import { EnvioAviso } from '../../componentes/EnvioAviso'
import { conSigno, Seccion } from './comun'

/** Panel del tesorero: dinero en cuentas, deudas de socios, pendientes y resultado del año. */
export function Tesoreria() {
  const { tiene } = useAuth()
  const actual = new Date().getFullYear()
  const [anio, setAnio] = useState(actual)
  const { data, isLoading, isError } = useResumen(anio, tiene(P.PAGOS_LISTAR))

  if (!tiene(P.PAGOS_LISTAR)) return <Navigate to="/pagos" replace />

  return (
    <>
      <Cabecera
        titulo="Tesorería"
        volver
        accion={tiene(P.PAGOS_PROCESAR) && (
          <Link to="/pagos/apuntar" className="-mr-1 flex min-h-11 items-center gap-1.5 rounded-full bg-tinta-900 px-4 text-[14px] font-semibold text-papel-50 active:bg-tinta-800">
            <Plus className="size-4" aria-hidden /> Apuntar
          </Link>
        )}
      />
      <main className="mx-auto max-w-lg space-y-6 px-5 pb-8">
        {isLoading ? (
          <Cargando />
        ) : isError || !data ? (
          <Aviso>No se ha podido cargar la tesorería.</Aviso>
        ) : (
          <>
            <Dinero resumen={data} />

            {(data.gastosPendientes ?? 0) > 0 && (
              <Link to="/pagos/libro?estado=PENDIENTE"
                className="flex items-center gap-3 rounded-2xl bg-azafran-200/70 p-4 text-azafran-700 active:bg-azafran-200">
                <Clock className="size-5 shrink-0" aria-hidden />
                <span className="flex-1 font-semibold text-tinta-900">
                  {data.gastosPendientes === 1 ? '1 gasto de socio por revisar' : `${data.gastosPendientes} gastos de socios por revisar`}
                </span>
                <ChevronRight className="size-5" aria-hidden />
              </Link>
            )}

            <div className="grid grid-cols-2 gap-3">
              <Link to="/pagos/socios" className="rounded-3xl bg-papel-50 p-4 shadow-tarjeta active:scale-[0.99]">
                <span className="block text-[13px] font-semibold text-tinta-500">Deben los socios</span>
                <span className="mt-1 block font-display text-[26px] font-semibold tabular-nums">{euros(data.debenSocios)}</span>
              </Link>
              <Link to="/pagos/socios" className="rounded-3xl bg-papel-50 p-4 shadow-tarjeta active:scale-[0.99]">
                <span className="block text-[13px] font-semibold text-tinta-500">Se debe a socios</span>
                <span className="mt-1 block font-display text-[26px] font-semibold tabular-nums">{euros(data.seDebeASocios)}</span>
              </Link>
            </div>

            {tiene(P.PAGOS_PROCESAR) && (
              <Link to="/pagos/cobrar" className="flex items-center gap-3 rounded-3xl bg-papel-50 p-4 shadow-tarjeta active:scale-[0.99]">
                <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-oliva-50 text-oliva-600">
                  <HandCoins className="size-5" aria-hidden />
                </span>
                <span className="flex-1">
                  <span className="block font-semibold">Mesa de cobro</span>
                  <span className="block text-[13px] text-tinta-500">Ve marcando a quien paga las cuotas</span>
                </span>
                <ChevronRight className="size-5 text-tinta-400" aria-hidden />
              </Link>
            )}

            {tiene(P.PAGOS_PROCESAR) && <AvisoDeudores />}

            <Seccion
              titulo="Resultado del año"
              accion={
                <div className="-my-2 flex items-center">
                  <button type="button" onClick={() => setAnio(anio - 1)} aria-label="Año anterior"
                    className="grid size-10 place-items-center rounded-full active:bg-tinta-900/5">
                    <ChevronLeft className="size-5" aria-hidden />
                  </button>
                  <span className="w-12 text-center font-semibold tabular-nums">{anio}</span>
                  <button type="button" onClick={() => setAnio(anio + 1)} disabled={anio >= actual} aria-label="Año siguiente"
                    className="grid size-10 place-items-center rounded-full active:bg-tinta-900/5 disabled:opacity-30">
                    <ChevronRight className="size-5" aria-hidden />
                  </button>
                </div>
              }
            >
              <ResultadoAnual resumen={data} anio={anio} />
            </Seccion>
          </>
        )}

        <Tarjeta className="divide-y divide-tinta-900/6 overflow-hidden">
          <FilaEnlace a="/pagos/libro" icono={<BookOpen className="size-5" />} titulo="Libro de movimientos" detalle="Todo lo apuntado, con filtros" />
          <FilaEnlace a="/pagos/socios" icono={<UsersRound className="size-5" />} titulo="Socios" detalle="Quién debe y cuánto" />
          <FilaEnlace a="/pagos/exportar" icono={<FileDown className="size-5" />} titulo="Exportar contabilidad" detalle="Excel o PDF para la gestoría" />
          <FilaEnlace a="/pagos/ajustes" icono={<Settings2 className="size-5" />} titulo="Cuota, gastos fijos y cuentas" />
        </Tarjeta>
      </main>
    </>
  )
}

function Dinero({ resumen }: { resumen: Resumen }) {
  const cuentas = resumen.cuentas?.filter((c) => c.activa || c.saldo) ?? []
  return (
    <div className="relative isolate overflow-hidden rounded-[1.75rem] bg-tinta-900 p-6 text-papel-100 shadow-tarjeta animate-entrar">
      <Patron className="text-azafran-300 opacity-[0.07]" tamano={44} />
      <div aria-hidden className="absolute -top-16 -right-10 -z-10 size-48 rounded-full bg-azafran-500/25 blur-3xl" />
      <p className="text-[12px] font-bold tracking-[0.14em] text-azafran-300/90 uppercase">Dinero de la asociación</p>
      <p className="mt-2 font-display text-[44px] leading-none font-semibold tabular-nums">{euros(resumen.totalCuentas)}</p>
      <ul className="mt-5 space-y-2">
        {cuentas.map((c) => (
          <li key={c.id}>
            <Link to={`/pagos/libro?cuentaId=${c.id}`} className="flex items-center gap-3 rounded-2xl bg-papel-100/8 px-3.5 py-2.5 ring-1 ring-papel-100/10 active:bg-papel-100/15">
              <Wallet className="size-4 text-azafran-300" aria-hidden />
              <span className="flex-1 truncate">{c.nombre}</span>
              <span className={`font-semibold tabular-nums ${(c.saldo ?? 0) < 0 ? 'text-alhena-50' : ''}`}>{euros(c.saldo)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

function ResultadoAnual({ resumen, anio }: { resumen: Resumen; anio: number }) {
  const lineas = resumen.porCategoria ?? []
  const ingresos = lineas.filter((l) => l.tipo === 'INGRESO')
  const gastos = lineas.filter((l) => l.tipo === 'GASTO')
  const maximo = Math.max(1, ...lineas.map((l) => l.importe ?? 0))
  const resultado = resumen.resultado ?? 0
  return (
    <Tarjeta className="p-5">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-[13px] font-semibold text-tinta-500">{resultado >= 0 ? 'Superávit' : 'Déficit'}</p>
          <p className={`font-display text-[32px] leading-tight font-semibold tabular-nums ${resultado < 0 ? 'text-alhena-600' : 'text-oliva-600'}`}>
            {conSigno(resultado)}
          </p>
        </div>
        <dl className="text-right text-[14px] tabular-nums">
          <div className="flex justify-end gap-2"><dt className="text-tinta-500">Ingresos</dt><dd className="font-semibold">{euros(resumen.ingresos)}</dd></div>
          <div className="flex justify-end gap-2"><dt className="text-tinta-500">Gastos</dt><dd className="font-semibold">{euros(resumen.gastos)}</dd></div>
        </dl>
      </div>
      {lineas.length === 0 ? (
        <p className="mt-4 text-[14px] text-tinta-500">No hay nada apuntado este año.</p>
      ) : (
        <div className="mt-5 space-y-5">
          <Barras titulo="Ingresos" lineas={ingresos} maximo={maximo} color="bg-oliva-600" anio={anio} />
          <Barras titulo="Gastos" lineas={gastos} maximo={maximo} color="bg-alhena-500" anio={anio} />
        </div>
      )}
    </Tarjeta>
  )
}

function Barras({ titulo, lineas, maximo, color, anio }: {
  anio: number
  titulo: string
  lineas: { categoriaId?: number; nombre?: string; importe?: number }[]
  maximo: number
  color: string
}) {
  if (!lineas.length) return null
  return (
    <div>
      <h3 className="mb-2 font-sans text-[12px] font-bold tracking-[0.12em] text-tinta-400 uppercase">{titulo}</h3>
      <ul className="space-y-2.5">
        {lineas.map((l) => (
          <li key={l.categoriaId}>
            <Link to={`/pagos/libro?categoriaId=${l.categoriaId}&anio=${anio}`} className="block">
              <div className="flex justify-between gap-2 text-[14px]">
                <span className="truncate">{l.nombre}</span>
                <span className="font-semibold tabular-nums">{euros(l.importe)}</span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-papel-200">
                <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.max(2, ((l.importe ?? 0) / maximo) * 100)}%` }} />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Aviso por email a quien debe dinero: sale solo el día configurado, o ahora a mano. */
function AvisoDeudores() {
  const { data, refetch } = useAvisoDeudas()
  const dia = data?.dia ?? 0
  const cuando = dia <= 0 ? 'El envío automático está desactivado.'
    : dia >= 31 ? 'Sale solo el último día de cada mes.' : `Sale solo el día ${dia} de cada mes.`
  const ultimo = data?.ultimoEnvio
    ? `Último: ${new Date(data.ultimoEnvio).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' })}`
      + (data.ultimoEnviados != null ? ` (${data.ultimoEnviados} ${data.ultimoEnviados === 1 ? 'socio' : 'socios'})` : '')
    : undefined
  return (
    <Seccion titulo="Avisos">
      <EnvioAviso
        icono={<BellRing className="size-5" aria-hidden />}
        titulo="Avisar a los deudores"
        descripcion={<>
          <p>Email a cada socio que debe dinero con lo que tiene pendiente. {cuando}</p>
          {ultimo && <p className="mt-1 text-[13px] text-tinta-500">{ultimo}</p>}
        </>}
        pregunta="¿Enviar ya el aviso a todos los socios que deben dinero?"
        enviar={enviarAvisoDeudas}
        alEnviar={() => void refetch()}
      />
    </Seccion>
  )
}
