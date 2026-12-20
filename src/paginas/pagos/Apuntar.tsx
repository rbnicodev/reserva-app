import { useMemo, useState } from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router'
import { Check, UsersRound } from 'lucide-react'
import { ErrorApi } from '../../api/cliente'
import { useAuth } from '../../auth/AuthProvider'
import { P } from '../../auth/permisos'
import { Cabecera } from '../../componentes/Cabecera'
import { Hoja } from '../../componentes/Hoja'
import { Aviso, Boton, Campo } from '../../componentes/ui'
import { euros } from '../../lib/dinero'
import { hoy } from '../../lib/fechas'
import { useApuntar, useCargarASocios, useCategorias, useCuentas, useSocios, type TipoMovimiento } from './api'
import { AreaTexto, BarraAccion, CampoImporte, leerImporte, Selector, SubirJustificante, textoImporte, TIPOS } from './comun'

/** Lo que apunta el tesorero, en el orden en que más se usa. */
const OPCIONES: { tipo: TipoMovimiento; texto: string; ayuda: string }[] = [
  { tipo: 'COBRO', texto: 'Cobro', ayuda: 'Un socio paga lo que debe' },
  { tipo: 'GASTO', texto: 'Gasto', ayuda: 'Sale dinero de una cuenta' },
  { tipo: 'INGRESO', texto: 'Ingreso', ayuda: 'Entra dinero que no es de un socio' },
  { tipo: 'CARGO', texto: 'Cargo', ayuda: 'Un pago puntual que deben uno o varios socios' },
  { tipo: 'ABONO', texto: 'Abono', ayuda: 'Rebaja lo que deben uno o varios socios (sobrante de una derrama, descuento, cargo de más). No mueve dinero: a quien ya pagó le queda a favor' },
  { tipo: 'PAGO_SOCIO', texto: 'Devolución', ayuda: 'Se devuelve dinero a un socio' },
  { tipo: 'TRASPASO', texto: 'Traspaso', ayuda: 'Mover dinero entre cuentas' },
]

const CON_CUENTA: TipoMovimiento[] = ['COBRO', 'GASTO', 'INGRESO', 'PAGO_SOCIO', 'TRASPASO']
const CON_SOCIO: TipoMovimiento[] = ['COBRO', 'PAGO_SOCIO']
/** Se apuntan a uno, varios o todos los socios de una vez y llevan categoría de ingreso. */
const A_VARIOS: TipoMovimiento[] = ['CARGO', 'ABONO']

export function Apuntar() {
  const { tiene } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [tipo, setTipo] = useState<TipoMovimiento>((params.get('tipo') as TipoMovimiento) || 'COBRO')
  const [socioId, setSocioId] = useState<number | undefined>(Number(params.get('socio')) || undefined)
  const [destinatarios, setDestinatarios] = useState<number[] | 'todos'>(
    A_VARIOS.includes(params.get('tipo') as TipoMovimiento) && params.get('socio') ? [Number(params.get('socio'))] : 'todos',
  )
  const [elegir, setElegir] = useState(false)
  const [importe, setImporte] = useState('')
  const [concepto, setConcepto] = useState('')
  const [fecha, setFecha] = useState(hoy())
  const [cuentaId, setCuentaId] = useState<number>()
  const [destinoId, setDestinoId] = useState<number>()
  const [categoriaId, setCategoriaId] = useState<number>()
  const [notas, setNotas] = useState('')
  const [adjuntoId, setAdjuntoId] = useState<number>()

  const { data: socios } = useSocios()
  const { data: cuentas } = useCuentas()
  const { data: categorias } = useCategorias()
  const apuntar = useApuntar()
  const cargar = useCargarASocios()
  const error = apuntar.error ?? cargar.error

  const activas = cuentas?.filter((c) => c.activa) ?? []
  const cuenta = cuentaId ?? activas[0]?.id
  const socio = socios?.find((s) => s.usuarioId === socioId)
  const tipoCategoria = tipo === 'GASTO' ? 'GASTO' : 'INGRESO'
  const opcionesCategoria = categorias?.filter((c) => c.tipo === tipoCategoria && c.activa) ?? []
  const categoria = categoriaId
    ?? (A_VARIOS.includes(tipo) ? opcionesCategoria.find((c) => c.codigo === 'APORTACIONES')?.id : undefined)
  const valor = leerImporte(importe)

  const conceptoPorDefecto = useMemo(() => {
    if (tipo === 'COBRO' && socio) return `Pago de ${socio.nombre}`
    if (tipo === 'PAGO_SOCIO' && socio) return `Devolución a ${socio.nombre}`
    if (tipo === 'TRASPASO') return 'Traspaso entre cuentas'
    return ''
  }, [tipo, socio])
  const textoConcepto = concepto || conceptoPorDefecto

  const valido = Boolean(valor && textoConcepto.trim() && fecha
    && (!CON_CUENTA.includes(tipo) || cuenta)
    && (tipo !== 'TRASPASO' || (destinoId && destinoId !== cuenta))
    && (!CON_SOCIO.includes(tipo) || socioId)
    && (!['GASTO', 'INGRESO', ...A_VARIOS].includes(tipo) || categoria)
    && (!A_VARIOS.includes(tipo) || destinatarios === 'todos' || destinatarios.length > 0))

  if (!tiene(P.PAGOS_PROCESAR)) return <Navigate to="/pagos" replace />

  function cambiarTipo(nuevo: TipoMovimiento) {
    setTipo(nuevo)
    setCategoriaId(undefined)
  }

  function elegirSocio(id: number | undefined) {
    setSocioId(id)
    const s = socios?.find((x) => x.usuarioId === id)
    // Sugiere lo que debe (cobro) o lo que se le debe (devolución)
    if (s && !importe) {
      const saldo = s.saldo ?? 0
      if (tipo === 'COBRO' && saldo > 0) setImporte(textoImporte(saldo))
      if (tipo === 'PAGO_SOCIO' && saldo < 0) setImporte(textoImporte(-saldo))
    }
  }

  function guardar() {
    if (!valor) return
    const volver = () => navigate(-1)
    if (A_VARIOS.includes(tipo)) {
      cargar.mutate(
        { abono: tipo === 'ABONO', fecha, concepto: textoConcepto, notas, importe: valor, categoriaId: categoria,
          usuarioIds: destinatarios === 'todos' ? undefined : destinatarios },
        { onSuccess: volver },
      )
      return
    }
    apuntar.mutate(
      {
        tipo, fecha, concepto: textoConcepto, notas, importe: valor,
        cuentaId: CON_CUENTA.includes(tipo) ? cuenta : undefined,
        cuentaDestinoId: tipo === 'TRASPASO' ? destinoId : undefined,
        categoriaId: ['GASTO', 'INGRESO'].includes(tipo) ? categoria : undefined,
        usuarioId: CON_SOCIO.includes(tipo) ? socioId : undefined,
        adjuntoId,
      },
      { onSuccess: volver },
    )
  }

  const ayuda = OPCIONES.find((o) => o.tipo === tipo)?.ayuda
  const numDestinatarios = destinatarios === 'todos' ? socios?.filter((s) => s.activo).length ?? 0 : destinatarios.length

  return (
    <>
      <Cabecera titulo="Apuntar" volver />
      <main className="mx-auto max-w-lg space-y-4 pb-40">
        <div className="flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none]">
          {OPCIONES.map((o) => {
            const Icono = TIPOS[o.tipo].icono
            const activo = o.tipo === tipo
            return (
              <button key={o.tipo} type="button" onClick={() => cambiarTipo(o.tipo)} aria-pressed={activo}
                className={`flex h-11 shrink-0 items-center gap-1.5 rounded-full px-4 text-[14px] font-semibold transition-colors
                  ${activo ? 'bg-tinta-900 text-papel-50' : 'bg-papel-50 text-tinta-700 ring-1 ring-tinta-900/10'}`}>
                <Icono className="size-4" aria-hidden /> {o.texto}
              </button>
            )
          })}
        </div>
        <div className="space-y-4 px-5">
          <p className="text-[14px] text-tinta-500">{ayuda}</p>
          {error && <Aviso>{error instanceof ErrorApi ? error.message : 'No se ha podido apuntar.'}</Aviso>}

          {CON_SOCIO.includes(tipo) && (
            <Selector id="socio" etiqueta="Socio" valor={socioId} alCambiar={(v) => elegirSocio(v ? Number(v) : undefined)}>
              <option value="">Elige un socio</option>
              {socios?.map((s) => (
                <option key={s.usuarioId} value={s.usuarioId}>
                  {s.nombre}{(s.saldo ?? 0) > 0 ? ` · debe ${euros(s.saldo)}` : (s.saldo ?? 0) < 0 ? ` · a favor ${euros(-(s.saldo ?? 0))}` : ''}
                </option>
              ))}
            </Selector>
          )}

          {A_VARIOS.includes(tipo) && (
            <button type="button" onClick={() => setElegir(true)}
              className="flex min-h-14 w-full items-center gap-3 rounded-2xl bg-papel-50 px-4 text-left ring-1 ring-tinta-900/12">
              <UsersRound className="size-5 text-tinta-500" aria-hidden />
              <span className="flex-1">
                <span className="block text-[13px] font-semibold text-tinta-500">A quién</span>
                <span className="block font-semibold">
                  {destinatarios === 'todos' ? `Todos los socios (${numDestinatarios})` : `${numDestinatarios} ${numDestinatarios === 1 ? 'socio' : 'socios'}`}
                </span>
              </span>
              <span className="text-[14px] font-semibold text-azafran-700">Cambiar</span>
            </button>
          )}

          <CampoImporte valor={importe} alCambiar={setImporte}
            etiqueta={A_VARIOS.includes(tipo) ? 'Importe por socio' : 'Importe'}
            ayuda={A_VARIOS.includes(tipo) && valor && numDestinatarios > 1 ? `Total: ${euros(valor * numDestinatarios)}` : undefined} />

          <Campo etiqueta="Concepto" name="concepto" value={textoConcepto} maxLength={255}
            onChange={(e) => setConcepto(e.target.value)}
            placeholder={tipo === 'GASTO' ? 'Recibo de la luz' : tipo === 'CARGO' ? 'Lotería de Navidad' : tipo === 'ABONO' ? 'Sobrante derrama tejado' : tipo === 'INGRESO' ? 'Donativo' : ''} />

          {CON_CUENTA.includes(tipo) && (
            <Selector id="cuenta" etiqueta={tipo === 'TRASPASO' ? 'Desde' : tipo === 'GASTO' || tipo === 'PAGO_SOCIO' ? 'Sale de' : 'Entra en'}
              valor={cuenta} alCambiar={(v) => setCuentaId(Number(v))}>
              {activas.map((c) => <option key={c.id} value={c.id}>{c.nombre} · {euros(c.saldo)}</option>)}
            </Selector>
          )}
          {tipo === 'TRASPASO' && (
            <Selector id="destino" etiqueta="Hacia" valor={destinoId} alCambiar={(v) => setDestinoId(v ? Number(v) : undefined)}>
              <option value="">Elige la cuenta</option>
              {activas.filter((c) => c.id !== cuenta).map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </Selector>
          )}

          {['GASTO', 'INGRESO', ...A_VARIOS].includes(tipo) && (
            <Selector id="categoria" etiqueta="Categoría" valor={categoria} alCambiar={(v) => setCategoriaId(v ? Number(v) : undefined)}>
              <option value="">Elige la categoría</option>
              {opcionesCategoria.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </Selector>
          )}

          <Campo etiqueta="Fecha" name="fecha" type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />

          {['GASTO', 'INGRESO'].includes(tipo) && <SubirJustificante adjuntoId={adjuntoId} alCambiar={setAdjuntoId} />}
          <AreaTexto etiqueta="Notas (opcional)" valor={notas} alCambiar={setNotas} />
        </div>
      </main>
      <BarraAccion>
        <Boton bloque disabled={!valido} cargando={apuntar.isPending || cargar.isPending} onClick={guardar}>
          {A_VARIOS.includes(tipo) && numDestinatarios > 1
            ? `${tipo === 'ABONO' ? 'Abonar' : 'Cargar'} a ${numDestinatarios} socios` : 'Apuntar'}
        </Boton>
      </BarraAccion>

      <Hoja abierta={elegir} alCerrar={() => setElegir(false)} titulo={tipo === 'ABONO' ? '¿A quién se le abona?' : '¿A quién se le carga?'}>
        <ElegirSocios
          socios={socios?.filter((s) => s.activo) ?? []}
          inicial={destinatarios}
          alElegir={(v) => {
            setDestinatarios(v)
            setElegir(false)
          }}
        />
      </Hoja>
    </>
  )
}

function ElegirSocios({ socios, inicial, alElegir }: {
  socios: { usuarioId?: number; nombre?: string }[]
  inicial: number[] | 'todos'
  alElegir: (v: number[] | 'todos') => void
}) {
  const [marcados, setMarcados] = useState<Set<number>>(
    new Set(inicial === 'todos' ? socios.map((s) => s.usuarioId!) : inicial),
  )
  const todos = marcados.size === socios.length
  const alternar = (id: number) => {
    const nuevo = new Set(marcados)
    if (nuevo.has(id)) nuevo.delete(id)
    else nuevo.add(id)
    setMarcados(nuevo)
  }
  return (
    <div>
      <button type="button" onClick={() => setMarcados(todos ? new Set() : new Set(socios.map((s) => s.usuarioId!)))}
        className="mb-2 text-[14px] font-semibold text-azafran-700">
        {todos ? 'Quitar todos' : 'Marcar todos'}
      </button>
      <ul className="-mx-5 max-h-[50dvh] divide-y divide-tinta-900/6 overflow-y-auto">
        {socios.map((s) => {
          const marcado = marcados.has(s.usuarioId!)
          return (
            <li key={s.usuarioId}>
              <button type="button" onClick={() => alternar(s.usuarioId!)} aria-pressed={marcado}
                className="flex min-h-13 w-full items-center gap-3 px-5 text-left active:bg-tinta-900/4">
                <span className={`grid size-6 place-items-center rounded-lg ${marcado ? 'bg-tinta-900 text-papel-50' : 'ring-2 ring-tinta-900/20'}`}>
                  {marcado && <Check className="size-4" aria-hidden />}
                </span>
                <span className="flex-1 font-semibold">{s.nombre}</span>
              </button>
            </li>
          )
        })}
      </ul>
      <Boton bloque className="mt-4" disabled={marcados.size === 0}
        onClick={() => alElegir(todos ? 'todos' : [...marcados])}>
        Listo ({marcados.size})
      </Boton>
    </div>
  )
}
