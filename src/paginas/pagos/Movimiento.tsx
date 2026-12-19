import { useState, type ReactNode } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { Ban, Check, ChevronRight, Undo2, X } from 'lucide-react'
import { ErrorApi } from '../../api/cliente'
import { useAuth } from '../../auth/AuthProvider'
import { P } from '../../auth/permisos'
import { Cabecera } from '../../componentes/Cabecera'
import { Hoja } from '../../componentes/Hoja'
import { Aviso, Boton, Campo, Cargando, Tarjeta } from '../../componentes/ui'
import { euros } from '../../lib/dinero'
import { haceCuanto } from '../../lib/fechas'
import {
  useAdjuntar, useAnular, useAprobar, useCategorias, useCuentas, useMovimiento, useRechazar, useRetirarGasto,
  type Movimiento as Mov,
} from './api'
import { BarraAccion, EstadoMovimiento, fechaConDia, Miniatura, Selector, SubirJustificante, tipoDe } from './comun'

export function Movimiento() {
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const { tiene, yo } = useAuth()
  const { data: m, isLoading, isError } = useMovimiento(id)
  const [hoja, setHoja] = useState<'anular' | 'aprobar' | 'rechazar' | 'retirar'>()
  const retirar = useRetirarGasto()
  const adjuntar = useAdjuntar()
  const anular = useAnular()
  const rechazar = useRechazar()

  if (isLoading) return <><Cabecera titulo="Movimiento" volver /><Cargando /></>
  if (isError || !m) {
    return (
      <>
        <Cabecera titulo="Movimiento" volver />
        <main className="mx-auto max-w-lg px-5"><Aviso>No se ha encontrado el movimiento.</Aviso></main>
      </>
    )
  }

  const tipo = tipoDe(m)
  const Icono = tipo.icono
  const gestor = tiene(P.PAGOS_PROCESAR)
  const pendiente = m.estado === 'PENDIENTE' && !m.anulado
  const propio = m.usuarioId === yo?.usuario_id
  const cerrado = m.anulado || m.estado === 'RECHAZADO'

  return (
    <>
      <Cabecera titulo={tipo.nombre} volver />
      <main className="mx-auto max-w-lg space-y-5 px-5 pb-40">
        <div className="text-center animate-entrar">
          <span className={`mx-auto grid size-14 place-items-center rounded-2xl ${tipo.tono}`}>
            <Icono className="size-7" aria-hidden />
          </span>
          <p className={`mt-3 font-display text-[44px] leading-none font-semibold tabular-nums ${cerrado ? 'text-tinta-400 line-through' : ''}`}>
            {euros(m.importe)}
          </p>
          <p className="mt-2 text-[17px] font-semibold">{m.concepto}</p>
          <div className="mt-2 flex justify-center"><EstadoMovimiento m={m} /></div>
        </div>

        {m.anulado && (
          <Aviso>
            Anulado {m.anuladoPorNombre ? `por ${m.anuladoPorNombre} ` : ''}{m.fechaAnulacion ? haceCuanto(m.fechaAnulacion) : ''}
            {m.motivoAnulacion ? `: «${m.motivoAnulacion}»` : ''}
          </Aviso>
        )}
        {m.estado === 'RECHAZADO' && (
          <Aviso>Rechazado por {m.revisadoPorNombre ?? 'el tesorero'}{m.motivoRechazo ? `: «${m.motivoRechazo}»` : ''}</Aviso>
        )}
        {pendiente && (
          <div className="rounded-2xl bg-azafran-200/60 p-4 text-[14px] leading-snug">
            {propio && !gestor ? 'El tesorero aún no lo ha revisado. Cuando lo apruebe, se te devolverá o se descontará de lo que debas.'
              : 'Gasto adelantado por un socio, pendiente de revisar.'}
          </div>
        )}

        <Tarjeta className="divide-y divide-tinta-900/6 px-5">
          <Dato titulo="Fecha">{fechaConDia(m.fecha)}</Dato>
          {m.usuarioNombre && (
            <Dato titulo="Socio">
              {tiene(P.PAGOS_LISTAR) ? (
                <Link to={`/pagos/socios/${m.usuarioId}`} className="inline-flex items-center gap-1 text-azafran-700">
                  {m.usuarioNombre} <ChevronRight className="size-4" aria-hidden />
                </Link>
              ) : m.usuarioNombre}
            </Dato>
          )}
          {m.cuentaNombre && <Dato titulo={m.tipo === 'TRASPASO' ? 'Desde' : 'Cuenta'}>{m.cuentaNombre}</Dato>}
          {m.cuentaDestinoNombre && <Dato titulo="Hacia">{m.cuentaDestinoNombre}</Dato>}
          {m.categoriaNombre && <Dato titulo="Categoría">{m.categoriaNombre}</Dato>}
          {m.notas && <Dato titulo="Notas"><span className="whitespace-pre-line">{m.notas}</span></Dato>}
          <Dato titulo="Apuntado">
            {m.origen === 'CUOTA' ? 'Cuota automática' : m.origen === 'MENU_MESA' ? 'Reserva de mesa' : m.registradoPorNombre ?? '—'}
            {m.fechaRegistro && <span className="text-tinta-500"> · {haceCuanto(m.fechaRegistro)}</span>}
          </Dato>
          {m.revisadoPorNombre && m.estado === 'CONFIRMADO' && <Dato titulo="Aprobado por">{m.revisadoPorNombre}</Dato>}
        </Tarjeta>

        {m.adjuntoId ? (
          <section>
            <h2 className="mb-2 px-1 font-sans text-[12px] font-bold tracking-[0.14em] text-tinta-500 uppercase">Justificante</h2>
            <Miniatura id={m.adjuntoId} grande />
          </section>
        ) : gestor && !m.anulado && ['GASTO', 'INGRESO', 'GASTO_SOCIO'].includes(m.tipo ?? '') ? (
          <SubirJustificante adjuntoId={undefined} alCambiar={(adjuntoId) => adjuntoId && adjuntar.mutate({ id, adjuntoId })} />
        ) : null}
      </main>

      {(pendiente && (gestor || propio)) || (gestor && !cerrado) ? (
        <BarraAccion>
          {pendiente && gestor ? (
            <>
              <Boton variante="secundario" className="flex-1" icono={<X className="size-4" />} onClick={() => setHoja('rechazar')}>Rechazar</Boton>
              <Boton className="flex-1" icono={<Check className="size-4" />} onClick={() => setHoja('aprobar')}>Aprobar</Boton>
            </>
          ) : pendiente && propio ? (
            <Boton variante="secundario" bloque icono={<Undo2 className="size-4" />} onClick={() => setHoja('retirar')}>Retirar el gasto</Boton>
          ) : (
            <Boton variante="secundario" bloque icono={<Ban className="size-4" />} onClick={() => setHoja('anular')}>Anular</Boton>
          )}
        </BarraAccion>
      ) : null}

      <Hoja abierta={hoja === 'anular'} alCerrar={() => setHoja(undefined)} titulo="Anular el movimiento">
        <PedirMotivo
          texto="El movimiento no se borra: queda en el libro tachado, con quién lo anuló y por qué, y deja de contar en los saldos."
          boton="Anular" peligro alTerminar={() => setHoja(undefined)} accion={anular} id={id} />
      </Hoja>
      <Hoja abierta={hoja === 'rechazar'} alCerrar={() => setHoja(undefined)} titulo="Rechazar el gasto">
        <PedirMotivo texto="El socio verá el motivo en su cuenta." boton="Rechazar" peligro
          alTerminar={() => setHoja(undefined)} accion={rechazar} id={id} />
      </Hoja>
      <Hoja abierta={hoja === 'aprobar'} alCerrar={() => setHoja(undefined)} titulo="Aprobar el gasto">
        <Aprobar m={m} alTerminar={() => setHoja(undefined)} />
      </Hoja>
      <Hoja abierta={hoja === 'retirar'} alCerrar={() => setHoja(undefined)} titulo="¿Retirar el gasto?">
        <p className="text-[15px] text-tinta-600">El tesorero ya no lo verá como pendiente.</p>
        {retirar.error && <div className="mt-3"><Aviso>{(retirar.error as ErrorApi).message}</Aviso></div>}
        <Boton variante="peligro" bloque className="mt-5" cargando={retirar.isPending}
          onClick={() => retirar.mutate(id, { onSuccess: () => navigate('/pagos', { replace: true }) })}>
          Retirar
        </Boton>
      </Hoja>
    </>
  )
}

function Dato({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="flex gap-4 py-3.5 text-[15px]">
      <span className="w-28 shrink-0 text-tinta-500">{titulo}</span>
      <span className="min-w-0 flex-1 font-semibold">{children}</span>
    </div>
  )
}

function PedirMotivo({ texto, boton, peligro, id, accion, alTerminar }: {
  texto: string
  boton: string
  peligro?: boolean
  id: number
  accion: ReturnType<typeof useAnular>
  alTerminar: () => void
}) {
  const [motivo, setMotivo] = useState('')
  return (
    <div className="space-y-4">
      <p className="text-[15px] text-tinta-600">{texto}</p>
      {accion.error && <Aviso>{(accion.error as ErrorApi).message}</Aviso>}
      <Campo etiqueta="Motivo" name="motivo" value={motivo} maxLength={255} autoFocus
        onChange={(e) => setMotivo(e.target.value)} placeholder="Apuntado dos veces" />
      <Boton variante={peligro ? 'peligro' : 'primario'} bloque disabled={!motivo.trim()} cargando={accion.isPending}
        onClick={() => accion.mutate({ id, motivo }, { onSuccess: alTerminar })}>
        {boton}
      </Boton>
    </div>
  )
}

function Aprobar({ m, alTerminar }: { m: Mov; alTerminar: () => void }) {
  const { data: categorias } = useCategorias()
  const { data: cuentas } = useCuentas()
  const aprobar = useAprobar()
  const [categoriaId, setCategoriaId] = useState<number | undefined>(m.categoriaId)
  const [cuentaId, setCuentaId] = useState<number | undefined>()
  return (
    <div className="space-y-4">
      {aprobar.error && <Aviso>{(aprobar.error as ErrorApi).message}</Aviso>}
      <Selector id="categoria" etiqueta="Categoría del gasto" valor={categoriaId} alCambiar={(v) => setCategoriaId(v ? Number(v) : undefined)}>
        <option value="">Elige la categoría</option>
        {categorias?.filter((c) => c.tipo === 'GASTO' && c.activa).map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
      </Selector>
      <Selector id="devolver" etiqueta="¿Se le devuelve ahora?" valor={cuentaId} alCambiar={(v) => setCuentaId(v ? Number(v) : undefined)}>
        <option value="">No, queda a su favor ({euros(m.importe)})</option>
        {cuentas?.filter((c) => c.activa).map((c) => <option key={c.id} value={c.id}>Sí, desde {c.nombre}</option>)}
      </Selector>
      <Boton bloque disabled={!categoriaId} cargando={aprobar.isPending}
        onClick={() => categoriaId && aprobar.mutate({ id: m.id!, categoriaId, cuentaId }, { onSuccess: alTerminar })}>
        Aprobar
      </Boton>
    </div>
  )
}
