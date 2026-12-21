import { useState } from 'react'
import { Navigate } from 'react-router'
import { CalendarClock, Minus, Plus, Wallet } from 'lucide-react'
import { ErrorApi } from '../../api/cliente'
import { useAuth } from '../../auth/AuthProvider'
import { P } from '../../auth/permisos'
import { Cabecera } from '../../componentes/Cabecera'
import { Hoja } from '../../componentes/Hoja'
import { Aviso, Boton, Campo, Tarjeta } from '../../componentes/ui'
import { euros } from '../../lib/dinero'
import { nombreMes } from '../../lib/fechas'
import {
  useAvisoDeudas, useBorrarGastoFijo, useCategorias, useGastosFijos, useGuardarGastoFijo, useSocios, useCuentas, useCuota, useFijarAvisoDeudas, useFijarCuota, useGuardarCategoria, useGuardarCuenta,
  type Categoria, type Cuenta, type GastoFijo,
} from './api'
import { CampoImporte, Etiqueta, leerImporte, Seccion, Selector, textoImporte } from './comun'

/** Cuota mensual, cuentas de dinero y categorías propias del local. */
export function AjustesTesoreria() {
  const { tiene } = useAuth()
  const { data: cuentas } = useCuentas()
  const { data: categorias } = useCategorias()
  const [cuenta, setCuenta] = useState<Cuenta | 'nueva'>()
  const [categoria, setCategoria] = useState<Categoria | 'nueva'>()
  const [gastoFijo, setGastoFijo] = useState<GastoFijo | 'nuevo'>()

  if (!tiene(P.PAGOS_PROCESAR)) return <Navigate to="/pagos/tesoreria" replace />

  const propias = categorias?.filter((c) => c.propia) ?? []
  return (
    <>
      <Cabecera titulo="Ajustes de tesorería" volver />
      <main className="mx-auto max-w-lg space-y-7 px-5 pb-8">
        <Cuota />
        <GastosFijos alElegir={setGastoFijo} />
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

      <Hoja abierta={Boolean(gastoFijo)} alCerrar={() => setGastoFijo(undefined)}
        titulo={gastoFijo === 'nuevo' ? 'Nuevo gasto fijo' : 'Gasto fijo'}>
        <FormGastoFijo gasto={gastoFijo === 'nuevo' ? undefined : gastoFijo} alTerminar={() => setGastoFijo(undefined)} />
      </Hoja>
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

/** Mes AAAA-MM → «diciembre» (sin año si es el año en curso). */
function mesEnTexto(mes: string, conAnio = !mes.startsWith(String(new Date().getFullYear()))) {
  const texto = nombreMes(mes + '-01').toLowerCase()
  return conAnio ? texto : texto.replace(/ de \d{4}$/, '')
}

function siguienteMes(mes: string) {
  const [a, m] = mes.split('-').map(Number)
  return m === 12 ? `${a + 1}-01` : `${a}-${String(m + 1).padStart(2, '0')}`
}

function Cuota() {
  const { data: estado } = useCuota()
  const actual = estado?.importe ?? 0
  const [importe, setImporte] = useState<string>()
  const [desdeYa, setDesdeYa] = useState(false)
  const fijar = useFijarCuota()
  const texto = importe ?? textoImporte(actual)
  const nuevo = texto.trim() === '' || texto.trim() === '0' ? 0 : leerImporte(texto)
  const cambiado = nuevo !== undefined && nuevo !== actual
  const mes = estado?.mes ?? new Date().toISOString().slice(0, 7)
  const proximo = siguienteMes(mes)
  const cargadas = estado?.cargadas ?? 0

  return (
    <Seccion titulo="Cuota mensual">
      <Tarjeta className="space-y-4 p-5">
        <p className="text-[14px] leading-snug text-tinta-600">
          La misma para todos los socios. Se carga sola cada mes (a los nuevos, en cuanto se dan de alta) y nunca dos
          veces el mismo mes. Pon 0 si no hay cuota.
        </p>
        {fijar.error && <Aviso>{(fijar.error as ErrorApi).message}</Aviso>}
        {estado && (
          <ul className="space-y-1 rounded-2xl bg-papel-200/60 px-4 py-3 text-[14px] leading-snug">
            <li>
              Cuota de {mesEnTexto(mes)}: {actual > 0
                ? <><b>{euros(actual)}</b>, cargada a {cargadas} {cargadas === 1 ? 'socio' : 'socios'}</>
                : 'no hay'}
            </li>
            {estado.desde && (
              <li>
                Desde {mesEnTexto(estado.desde)}: <b>{estado.proximoImporte ? euros(estado.proximoImporte) : 'sin cuota'}</b>
              </li>
            )}
          </ul>
        )}
        <CampoImporte valor={texto} alCambiar={setImporte} etiqueta="Importe al mes" />
        {cambiado && (
          <>
            <div>
              <p className="mb-1.5 text-[13px] font-semibold text-tinta-700">¿Desde cuándo?</p>
              <div className="grid grid-cols-2 gap-1 rounded-2xl bg-tinta-900/6 p-1" role="radiogroup" aria-label="Desde cuándo">
                {([[false, `Desde ${mesEnTexto(proximo, false)}`], [true, `Ya en ${mesEnTexto(mes, false)}`]] as const).map(([ya, etiqueta]) => (
                  <button key={String(ya)} type="button" role="radio" aria-checked={desdeYa === ya} onClick={() => setDesdeYa(ya)}
                    className={`h-11 rounded-xl text-[15px] font-semibold ${desdeYa === ya ? 'bg-papel-50 shadow-sm' : 'text-tinta-600'}`}>
                    {etiqueta}
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[13px] leading-snug text-tinta-500">
                {desdeYa
                  ? cargadas > 0
                    ? nuevo
                      ? `Las ${cargadas} cuotas de ${mesEnTexto(mes)} ya cargadas pasan a ${euros(nuevo)}.`
                      : `Se anulan las ${cargadas} cuotas de ${mesEnTexto(mes)} ya cargadas.`
                    : `Se carga esta noche a quien no tenga la de ${mesEnTexto(mes)}.`
                  : `${mesEnTexto(mes)[0].toUpperCase() + mesEnTexto(mes).slice(1)} se queda como está.`}
              </p>
            </div>
            <Boton className="w-full" cargando={fijar.isPending}
              onClick={() => fijar.mutate({ importe: nuevo, desde: desdeYa ? mes : proximo },
                { onSuccess: () => { setImporte(undefined); setDesdeYa(false) } })}>
              Guardar
            </Boton>
          </>
        )}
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
      <CampoImporte id="saldo-inicial" valor={saldoInicial} alCambiar={setSaldoInicial} etiqueta="Saldo inicial"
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

const cuandoSeApunta = (dia?: number) => (dia && dia >= 31 ? 'el último día' : `el día ${dia}`)

/** Gastos que se repiten cada mes: los paga un socio (se le abona) o el local desde una cuenta. */
function GastosFijos({ alElegir }: { alElegir: (g: GastoFijo | 'nuevo') => void }) {
  const { data } = useGastosFijos()
  return (
    <Seccion titulo="Gastos fijos" accion={<BotonAnadir onClick={() => alElegir('nuevo')} />}>
      {data?.length ? (
        <Tarjeta className="divide-y divide-tinta-900/6 overflow-hidden">
          {data.map((g) => (
            <button key={g.id} type="button" onClick={() => alElegir(g)}
              className={`flex min-h-15 w-full items-center gap-3 px-4 py-3 text-left active:bg-tinta-900/4 ${g.activo ? '' : 'opacity-60'}`}>
              <CalendarClock className="size-5 shrink-0 text-tinta-500" aria-hidden />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{g.concepto}</span>
                <span className="block truncate text-[13px] text-tinta-500">
                  {g.usuarioId ? `Lo paga ${g.usuarioNombre}` : `${g.cuentaNombre}${g.pagoAutomatico ? ', domiciliado' : ''}`} · {cuandoSeApunta(g.dia)}
                </span>
              </span>
              {!g.activo && <Etiqueta>Pausado</Etiqueta>}
              <span className="font-semibold tabular-nums">{euros(g.importe)}</span>
            </button>
          ))}
        </Tarjeta>
      ) : (
        <p className="px-1 text-[14px] text-tinta-500">
          Internet, alquiler, luz… Si lo paga un socio, cada mes se le descuenta de lo que debe. Si lo paga el local, cada mes queda pendiente de pagar.
        </p>
      )}
    </Seccion>
  )
}

function FormGastoFijo({ gasto, alTerminar }: { gasto?: GastoFijo; alTerminar: () => void }) {
  const guardar = useGuardarGastoFijo()
  const borrar = useBorrarGastoFijo()
  const { data: socios } = useSocios()
  const { data: cuentas } = useCuentas()
  const { data: categorias } = useCategorias()
  const [concepto, setConcepto] = useState(gasto?.concepto ?? '')
  const [importe, setImporte] = useState(textoImporte(gasto?.importe))
  const [pagador, setPagador] = useState<'socio' | 'local'>(gasto?.cuentaId ? 'local' : 'socio')
  const [usuarioId, setUsuarioId] = useState(gasto?.usuarioId)
  const [cuentaId, setCuentaId] = useState(gasto?.cuentaId)
  const [categoriaId, setCategoriaId] = useState(gasto?.categoriaId)
  const [dia, setDia] = useState(gasto?.dia ?? 1)
  const [activo, setActivo] = useState(gasto?.activo ?? true)
  const [domiciliado, setDomiciliado] = useState(gasto?.pagoAutomatico ?? false)
  const [esteMes, setEsteMes] = useState(true)
  const [confirmarBorrado, setConfirmarBorrado] = useState(false)

  const activas = cuentas?.filter((c) => c.activa) ?? []
  const cuenta = cuentaId ?? activas.find((c) => c.tipo === 'BANCO')?.id ?? activas[0]?.id
  const valor = leerImporte(importe)
  const valido = Boolean(concepto.trim() && valor && categoriaId && (pagador === 'socio' ? usuarioId : cuenta))
  const error = guardar.error ?? borrar.error
  const mes = new Date().toLocaleDateString('es-ES', { month: 'long' })

  return (
    <div className="space-y-4">
      {error && <Aviso>{(error as ErrorApi).message}</Aviso>}
      <Campo etiqueta="Concepto" name="concepto" value={concepto} maxLength={200} onChange={(e) => setConcepto(e.target.value)}
        placeholder="Internet" />
      <CampoImporte id="importe-fijo" valor={importe} alCambiar={setImporte} etiqueta="Importe al mes" />

      <div>
        <p className="mb-1.5 text-[13px] font-semibold text-tinta-700">Quién lo paga</p>
        <div className="grid grid-cols-2 gap-2" role="group" aria-label="Quién lo paga">
          {([['socio', 'Un socio'], ['local', 'El local']] as const).map(([clave, texto]) => (
            <button key={clave} type="button" onClick={() => setPagador(clave)} aria-pressed={pagador === clave}
              className={`h-11 rounded-full text-[14px] font-semibold
                ${pagador === clave ? 'bg-tinta-900 text-papel-50' : 'bg-papel-50 text-tinta-700 ring-1 ring-tinta-900/10'}`}>
              {texto}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-[13px] text-tinta-500">
          {pagador === 'socio'
            ? 'Lo adelanta de su bolsillo: cada mes se le descuenta de lo que debe.'
            : 'Cada mes queda pendiente de pagar; sale de la cuenta cuando se apunta el pago.'}
        </p>
      </div>

      {pagador === 'socio' ? (
        <Selector id="socio" etiqueta="Socio" valor={usuarioId} alCambiar={(v) => setUsuarioId(v ? Number(v) : undefined)}>
          <option value="">Elige un socio</option>
          {socios?.filter((s) => s.activo || s.usuarioId === usuarioId).map((s) => (
            <option key={s.usuarioId} value={s.usuarioId}>{s.nombre}</option>
          ))}
        </Selector>
      ) : (
        <>
          <Selector id="cuenta" etiqueta="Sale de" valor={cuenta} alCambiar={(v) => setCuentaId(Number(v))}>
            {activas.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </Selector>
          <label className="flex min-h-12 items-center gap-3">
            <input type="checkbox" checked={domiciliado} onChange={(e) => setDomiciliado(e.target.checked)} className="size-5 accent-tinta-900" />
            <span>
              <span className="block font-semibold">Domiciliado: se paga solo</span>
              <span className="block text-[13px] text-tinta-500">Se apunta directamente como gasto, sin esperar a confirmar el pago</span>
            </span>
          </label>
        </>
      )}

      <Selector id="categoria" etiqueta="Categoría" valor={categoriaId} alCambiar={(v) => setCategoriaId(v ? Number(v) : undefined)}>
        <option value="">Elige la categoría</option>
        {categorias?.filter((c) => c.tipo === 'GASTO' && (c.activa || c.id === categoriaId)).map((c) => (
          <option key={c.id} value={c.id}>{c.nombre}</option>
        ))}
      </Selector>

      <div>
        <p className="mb-1.5 text-[13px] font-semibold text-tinta-700">Se apunta cada mes</p>
        <div className="flex items-center gap-3">
          <button type="button" aria-label="Un día antes" disabled={dia <= 1} onClick={() => setDia(dia >= 31 ? 28 : dia - 1)}
            className="grid size-11 place-items-center rounded-full bg-papel-50 ring-1 ring-tinta-900/12 disabled:opacity-30">
            <Minus className="size-4" aria-hidden />
          </button>
          <span className="min-w-28 text-center font-semibold">{dia >= 31 ? 'El último día' : `El día ${dia}`}</span>
          <button type="button" aria-label="Un día después" disabled={dia >= 31} onClick={() => setDia(dia >= 28 ? 31 : dia + 1)}
            className="grid size-11 place-items-center rounded-full bg-papel-50 ring-1 ring-tinta-900/12 disabled:opacity-30">
            <Plus className="size-4" aria-hidden />
          </button>
        </div>
      </div>

      {gasto ? (
        <label className="flex min-h-12 items-center gap-3">
          <input type="checkbox" checked={activo} onChange={(e) => setActivo(e.target.checked)} className="size-5 accent-tinta-900" />
          <span>
            <span className="block font-semibold">Activo</span>
            <span className="block text-[13px] text-tinta-500">Desmárcalo para pausarlo sin borrarlo</span>
          </span>
        </label>
      ) : (
        <label className="flex min-h-12 items-center gap-3">
          <input type="checkbox" checked={esteMes} onChange={(e) => setEsteMes(e.target.checked)} className="size-5 accent-tinta-900" />
          <span>
            <span className="block font-semibold">Apuntar ya el de {mes}</span>
            <span className="block text-[13px] text-tinta-500">Desmárcalo si este mes ya está apuntado a mano</span>
          </span>
        </label>
      )}
      {gasto && <p className="text-[13px] text-tinta-500">Los cambios valen para los meses que vienen; lo ya apuntado no cambia.</p>}

      <Boton bloque disabled={!valido} cargando={guardar.isPending}
        onClick={() => guardar.mutate({
          id: gasto?.id, concepto, importe: valor!, categoriaId: categoriaId!, dia, activo,
          pagoAutomatico: pagador === 'local' && domiciliado,
          usuarioId: pagador === 'socio' ? usuarioId : undefined,
          cuentaId: pagador === 'local' ? cuenta : undefined,
          esteMes: gasto ? undefined : esteMes,
        }, { onSuccess: alTerminar })}>
        Guardar
      </Boton>
      {gasto && (confirmarBorrado ? (
        <div className="rounded-2xl bg-alhena-50 p-4">
          <p className="text-[14px]">Dejará de apuntarse. Lo de meses anteriores se queda en el libro.</p>
          <div className="mt-3 flex gap-2">
            <Boton variante="peligro" cargando={borrar.isPending} onClick={() => borrar.mutate(gasto.id!, { onSuccess: alTerminar })}>
              Borrar
            </Boton>
            <Boton variante="fantasma" onClick={() => setConfirmarBorrado(false)}>Cancelar</Boton>
          </div>
        </div>
      ) : (
        <Boton variante="fantasma" bloque onClick={() => setConfirmarBorrado(true)}>Borrar gasto fijo</Boton>
      ))}
    </div>
  )
}
