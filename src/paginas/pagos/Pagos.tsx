import { Link } from 'react-router'
import { ChevronRight, Landmark, ReceiptText, ShoppingBag } from 'lucide-react'
import { useAuth } from '../../auth/AuthProvider'
import { P } from '../../auth/permisos'
import { Cabecera } from '../../componentes/Cabecera'
import { Patron } from '../../componentes/marca'
import { Aviso, Boton, Cargando, Tarjeta } from '../../componentes/ui'
import { euros } from '../../lib/dinero'
import { useMiCuenta, useMisMovimientos, useResumen } from './api'
import { FilaMovimiento, Seccion } from './comun'

/** Cuenta del socio: lo que debe o se le debe y sus movimientos. El tesorero entra desde aquí a la tesorería. */
export function Pagos() {
  const { tiene } = useAuth()
  const tesorero = tiene(P.PAGOS_LISTAR)
  const cuenta = useMiCuenta()
  const movimientos = useMisMovimientos()

  return (
    <>
      <Cabecera titulo="Pagos" />
      <main className="mx-auto max-w-lg space-y-6 px-5 pb-8">
        {cuenta.isLoading ? (
          <Cargando />
        ) : cuenta.isError || !cuenta.data ? (
          <Aviso>No se ha podido cargar tu cuenta.</Aviso>
        ) : (
          <TarjetaSaldo
            saldo={cuenta.data.saldo ?? 0}
            cuota={cuenta.data.cuotaMensual ?? 0}
            exento={Boolean(cuenta.data.exentoCuota)}
            pendientes={cuenta.data.gastosPendientes ?? 0}
          />
        )}

        <Link
          to="/pagos/gasto"
          className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-papel-50 px-5 text-[15px] font-semibold
            ring-1 ring-tinta-900/12 ring-inset active:bg-papel-200"
        >
          <ShoppingBag className="size-5" aria-hidden /> He pagado algo del cuartelillo
        </Link>

        {tesorero && <AccesoTesoreria />}

        <Seccion titulo="Tus movimientos">
          {movimientos.isLoading ? (
            <Cargando />
          ) : !movimientos.data?.length ? (
            <Tarjeta className="p-6 text-center">
              <ReceiptText className="mx-auto size-8 text-tinta-300" aria-hidden />
              <p className="mt-3 font-semibold">Aún no hay movimientos</p>
              <p className="mt-1 text-[15px] text-tinta-500">Aquí verás tus cuotas, menús, pagos y gastos.</p>
            </Tarjeta>
          ) : (
            <>
              <Tarjeta className="divide-y divide-tinta-900/6 overflow-hidden">
                {movimientos.data.map((m) => (
                  <FilaMovimiento key={m.id} m={m} vista="socio" a={`/pagos/movimientos/${m.id}`} />
                ))}
              </Tarjeta>
              {movimientos.hasNextPage && (
                <Boton variante="fantasma" bloque className="mt-2" cargando={movimientos.isFetchingNextPage}
                  onClick={() => movimientos.fetchNextPage()}>
                  Ver anteriores
                </Boton>
              )}
            </>
          )}
        </Seccion>
      </main>
    </>
  )
}

function TarjetaSaldo({ saldo, cuota, exento, pendientes }: { saldo: number; cuota: number; exento: boolean; pendientes: number }) {
  const debe = saldo > 0
  const aFavor = saldo < 0
  return (
    <div className="relative isolate overflow-hidden rounded-[1.75rem] bg-tinta-900 p-6 text-papel-100 shadow-tarjeta animate-entrar">
      <Patron className="text-azafran-300 opacity-[0.07]" tamano={44} />
      <div aria-hidden className={`absolute -right-12 -bottom-16 -z-10 size-48 rounded-full blur-3xl
        ${debe ? 'bg-alhena-500/30' : 'bg-azafran-500/25'}`} />
      <p className="text-[12px] font-bold tracking-[0.14em] text-azafran-300/90 uppercase">Tu saldo</p>
      {debe || aFavor ? (
        <>
          <p className="mt-2 text-[15px] text-papel-100/70">{debe ? 'Debes' : 'Te debemos'}</p>
          <p className="font-display text-[44px] leading-none font-semibold tabular-nums">{euros(Math.abs(saldo))}</p>
        </>
      ) : (
        <p className="mt-2 font-display text-[36px] leading-tight font-semibold">
          Estás <span className="text-azafran-300 italic">al día</span>
        </p>
      )}
      <div className="mt-5 flex flex-wrap gap-2 text-[13px]">
        {cuota > 0 && (
          <span className="rounded-full bg-papel-100/10 px-3 py-1 ring-1 ring-papel-100/15">
            {exento ? 'Exento de cuota' : `Cuota: ${euros(cuota)} al mes`}
          </span>
        )}
        {pendientes > 0 && (
          <span className="rounded-full bg-azafran-300/20 px-3 py-1 text-azafran-200 ring-1 ring-azafran-300/30">
            {pendientes === 1 ? '1 gasto por revisar' : `${pendientes} gastos por revisar`}
          </span>
        )}
      </div>
    </div>
  )
}

function AccesoTesoreria() {
  const anio = new Date().getFullYear()
  const { data } = useResumen(anio)
  return (
    <Link to="/pagos/tesoreria" className="flex items-center gap-4 rounded-3xl bg-azafran-400 p-4 text-tinta-900 shadow-tarjeta active:scale-[0.99]">
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-tinta-900 text-azafran-300">
        <Landmark className="size-6" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-[20px] font-semibold">Tesorería</span>
        <span className="block truncate text-[13px] text-tinta-800">
          {data ? `${euros(data.totalCuentas)} en cuentas` : 'Cuentas, socios y resumen'}
          {data?.gastosPendientes ? ` · ${data.gastosPendientes} por revisar` : ''}
        </span>
      </span>
      <ChevronRight className="size-5 text-tinta-900/60" aria-hidden />
    </Link>
  )
}
