import { useState } from 'react'
import { Navigate } from 'react-router'
import { Minus, Plus, Wallet } from 'lucide-react'
import { ErrorApi } from '../../api/cliente'
import { useAuth } from '../../auth/AuthProvider'
import { P } from '../../auth/permisos'
import { Cabecera } from '../../componentes/Cabecera'
import { Hoja } from '../../componentes/Hoja'
import { Aviso, Boton, Campo, Tarjeta } from '../../componentes/ui'
import { euros } from '../../lib/dinero'
import { nombreMes } from '../../lib/fechas'
import {
  useAvisoDeudas, useCategorias, useCuentas, useFijarAvisoDeudas, useFijarCuota, useGenerarCuotas, useGuardarCategoria, useGuardarCuenta, useResumen,
  type Categoria, type Cuenta,
} from './api'
import { CampoImporte, Etiqueta, leerImporte, Seccion, Selector, textoImporte } from './comun'

/** Cuota mensual, cuentas de dinero y categorías propias del local. */
export function AjustesTesoreria() {
  const { tiene } = useAuth()
  const { data: cuentas } = useCuentas()
  const { data: categorias } = useCategorias()
  const [cuenta, setCuenta] = useState<Cuenta | 'nueva'>()
  const [categoria, setCategoria] = useState<Categoria | 'nueva'>()

  if (!tiene(P.PAGOS_PROCESAR)) return <Navigate to="/pagos/tesoreria" replace />

  const propias = categorias?.filter((c) => c.propia) ?? []
  return (
    <>
      <Cabecera titulo="Ajustes de tesorería" volver />
      <main className="mx-auto max-w-lg space-y-7 px-5 pb-8">
        <Cuota />
        <DiaAvisoDeudas />

        <Seccion titulo="Cuentas" accion={<BotonAnadir onClick={() => setCuenta('nueva')} />}>
          <Tarjeta className="divide-y divide-tinta-900/6 overflow-hidden">
            {cuentas?.map((c) => (
              <button key={c.id} type="button" onClick={() => setCuenta(c)}
                className="flex min-h-14 w-full items-center gap-3 px-4 text-left active:bg-tinta-900/4">
                <Wallet className="size-5 text-tinta-500" aria-hidden />
                <span className="flex-1 font-semibold">{c.nombre}</span>
                {!c.activa && <Etiqueta>Cerrada</Etiqueta>}
                <span className="font-semibold tabular-nums">{euros(c.saldo)}</span>
              </button>
            ))}
          </Tarjeta>
        </Seccion>

        <Seccion titulo="Categorías propias" accion={<BotonAnadir onClick={() => setCategoria('nueva')} />}>
          {propias.length ? (
            <Tarjeta className="divide-y divide-tinta-900/6 overflow-hidden">
              {propias.map((c) => (
                <button key={c.id} type="button" onClick={() => setCategoria(c)}
                  className="flex min-h-13 w-full items-center gap-3 px-4 text-left active:bg-tinta-900/4">
                  <span className="flex-1 font-semibold">{c.nombre}</span>
                  {!c.activa && <Etiqueta>Desactivada</Etiqueta>}
                  <Etiqueta tono={c.tipo === 'GASTO' ? 'bg-alhena-50 text-alhena-600' : 'bg-oliva-50 text-oliva-600'}>
                    {c.tipo === 'GASTO' ? 'Gasto' : 'Ingreso'}
                  </Etiqueta>
                </button>
              ))}
            </Tarjeta>
          ) : (
            <p className="px-1 text-[14px] text-tinta-500">
              Hay {categorias?.length ?? 0} categorías comunes (cuotas, comidas, alquiler, luz…). Añade las que os falten.
            </p>
          )}
        </Seccion>
      </main>

      <Hoja abierta={Boolean(cuenta)} alCerrar={() => setCuenta(undefined)} titulo={cuenta === 'nueva' ? 'Nueva cuenta' : 'Cuenta'}>
        <FormCuenta cuenta={cuenta === 'nueva' ? undefined : cuenta} alTerminar={() => setCuenta(undefined)} />
      </Hoja>
      <Hoja abierta={Boolean(categoria)} alCerrar={() => setCategoria(undefined)} titulo={categoria === 'nueva' ? 'Nueva categoría' : 'Categoría'}>
        <FormCategoria categoria={categoria === 'nueva' ? undefined : categoria} alTerminar={() => setCategoria(undefined)} />
      </Hoja>
    </>
  )
}

function BotonAnadir({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="-my-2 flex min-h-10 items-center gap-1 text-[14px] font-semibold text-azafran-700">
      <Plus className="size-4" aria-hidden /> Añadir
    </button>
  )
}

function Cuota() {
  const anio = new Date().getFullYear()
  const { data: resumen } = useResumen(anio)
  const actual = resumen?.cuotaMensual ?? 0
  const [importe, setImporte] = useState<string>()
  const fijar = useFijarCuota()
  const generar = useGenerarCuotas()
  const texto = importe ?? textoImporte(actual)
  const nuevo = texto.trim() === '' || texto.trim() === '0' ? 0 : leerImporte(texto)
  const cambiado = nuevo !== undefined && nuevo !== actual
  const mes = new Date().toISOString().slice(0, 7)

  return (
    <Seccion titulo="Cuota mensual">
      <Tarjeta className="space-y-4 p-5">
        <p className="text-[14px] leading-snug text-tinta-600">
          La misma para todos los socios. Se carga sola el día 1 de cada mes (a los nuevos, en cuanto se dan de alta).
          Pon 0 si no hay cuota.
        </p>
        {(fijar.error || generar.error) && <Aviso>{((fijar.error ?? generar.error) as ErrorApi).message}</Aviso>}
        {generar.data && (
          <Aviso tipo="exito">
            {generar.data.creadas ? `Cuotas de ${nombreMes(mes + '-01').toLowerCase()} cargadas a ${generar.data.creadas} socios.`
              : 'Todos los socios tenían ya la cuota de este mes.'}
          </Aviso>
        )}
        <CampoImporte valor={texto} alCambiar={setImporte} etiqueta="Importe al mes" />
        <div className="flex gap-3">
          {cambiado && (
            <Boton className="flex-1" cargando={fijar.isPending}
              onClick={() => fijar.mutate(nuevo, { onSuccess: () => setImporte(undefined) })}>
              Guardar
            </Boton>
          )}
          {actual > 0 && !cambiado && (
            <Boton variante="secundario" className="flex-1" cargando={generar.isPending} onClick={() => generar.mutate(mes)}>
              Cargar ya la de este mes
            </Boton>
          )}
        </div>
      </Tarjeta>
    </Seccion>
  )
}

const textoDia = (d: number) => (d <= 0 ? 'No se envía' : d >= 31 ? 'Último día' : `Día ${d}`)

function DiaAvisoDeudas() {
  const { data } = useAvisoDeudas()
  const fijar = useFijarAvisoDeudas()
  const [dia, setDia] = useState<number>()
  const actual = data?.dia ?? 0
  const valor = dia ?? actual
  const boton = 'grid size-11 place-items-center rounded-full bg-papel-200/80 active:bg-papel-200 disabled:opacity-30'
  // De 1 a 28 existen todos los meses; después, «último día» (31)
  const menos = valor >= 31 ? 28 : valor - 1
  const mas = valor >= 28 ? 31 : valor + 1
  return (
    <Seccion titulo="Aviso de deudas">
      <Tarjeta className="space-y-4 p-5">
        <p className="text-[14px] leading-snug text-tinta-600">
          Ese día de cada mes se envía un email a cada socio que debe dinero con lo que tiene pendiente.
        </p>
        {fijar.error && <Aviso>{(fijar.error as ErrorApi).message}</Aviso>}
        <div className="flex items-center justify-between gap-3">
          <button type="button" className={boton} aria-label="Día anterior" disabled={valor <= 0} onClick={() => setDia(menos)}>
            <Minus className="size-4" aria-hidden />
          </button>
          <span className={`font-display text-[22px] font-semibold ${valor !== actual ? 'text-azafran-700' : ''}`} aria-live="polite">
            {textoDia(valor)}
          </span>
          <button type="button" className={boton} aria-label="Día siguiente" disabled={valor >= 31} onClick={() => setDia(mas)}>
            <Plus className="size-4" aria-hidden />
          </button>
        </div>
        {valor !== actual && (
          <Boton bloque cargando={fijar.isPending} onClick={() => fijar.mutate(valor, { onSuccess: () => setDia(undefined) })}>
            Guardar
          </Boton>
        )}
      </Tarjeta>
    </Seccion>
  )
}

function FormCuenta({ cuenta, alTerminar }: { cuenta?: Cuenta; alTerminar: () => void }) {
  const guardar = useGuardarCuenta()
  const [nombre, setNombre] = useState(cuenta?.nombre ?? '')
  const [tipo, setTipo] = useState(cuenta?.tipo ?? 'BANCO')
  const [saldoInicial, setSaldoInicial] = useState(textoImporte(cuenta?.saldoInicial))
  return (
    <div className="space-y-4">
      {guardar.error && <Aviso>{(guardar.error as ErrorApi).message}</Aviso>}
      <Campo etiqueta="Nombre" name="nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Banco Sabadell" />
      <Selector id="tipo" etiqueta="Tipo" valor={tipo} alCambiar={setTipo}>
        <option value="CAJA">Caja (efectivo)</option>
        <option value="BANCO">Cuenta bancaria</option>
        <option value="OTRA">Otra</option>
      </Selector>
      <CampoImporte valor={saldoInicial} alCambiar={setSaldoInicial} etiqueta="Saldo inicial"
        ayuda="Lo que había al empezar a usar la app. Después, el saldo lo calculan los movimientos." />
      <Boton bloque disabled={!nombre.trim()} cargando={guardar.isPending && guardar.variables?.activa !== false}
        onClick={() => guardar.mutate({ id: cuenta?.id, nombre, tipo, saldoInicial: leerImporte(saldoInicial) ?? 0, activa: cuenta?.activa ?? true },
          { onSuccess: alTerminar })}>
        Guardar
      </Boton>
      {cuenta && (
        <Boton variante="fantasma" bloque cargando={guardar.isPending && guardar.variables?.activa === !cuenta.activa}
          onClick={() => guardar.mutate({ id: cuenta.id, nombre: cuenta.nombre!, tipo: cuenta.tipo!, activa: !cuenta.activa },
            { onSuccess: alTerminar })}>
          {cuenta.activa ? 'Cerrar la cuenta' : 'Volver a abrirla'}
        </Boton>
      )}
    </div>
  )
}

function FormCategoria({ categoria, alTerminar }: { categoria?: Categoria; alTerminar: () => void }) {
  const guardar = useGuardarCategoria()
  const [nombre, setNombre] = useState(categoria?.nombre ?? '')
  const [tipo, setTipo] = useState(categoria?.tipo ?? 'GASTO')
  const [activa, setActiva] = useState(categoria?.activa ?? true)
  return (
    <div className="space-y-4">
      {guardar.error && <Aviso>{(guardar.error as ErrorApi).message}</Aviso>}
      <Campo etiqueta="Nombre" name="nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Pólvora y cohetes" />
      {!categoria && (
        <Selector id="tipo" etiqueta="Tipo" valor={tipo} alCambiar={setTipo}>
          <option value="GASTO">Gasto</option>
          <option value="INGRESO">Ingreso</option>
        </Selector>
      )}
      {categoria && (
        <label className="flex min-h-12 items-center gap-3">
          <input type="checkbox" checked={activa} onChange={(e) => setActiva(e.target.checked)} className="size-5 accent-tinta-900" />
          <span className="font-semibold">Activa</span>
        </label>
      )}
      <Boton bloque disabled={!nombre.trim()} cargando={guardar.isPending}
        onClick={() => guardar.mutate({ id: categoria?.id, nombre, tipo, activa }, { onSuccess: alTerminar })}>
        Guardar
      </Boton>
    </div>
  )
}
