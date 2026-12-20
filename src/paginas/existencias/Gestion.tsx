import { useState } from 'react'
import { Navigate } from 'react-router'
import { Plus } from 'lucide-react'
import { ErrorApi } from '../../api/cliente'
import { useAuth } from '../../auth/AuthProvider'
import { P } from '../../auth/permisos'
import { Cabecera } from '../../componentes/Cabecera'
import { Hoja } from '../../componentes/Hoja'
import { Aviso, Boton, Campo, Cargando, Tarjeta } from '../../componentes/ui'
import { euros } from '../../lib/dinero'
import { useCategorias, useCuentas } from '../pagos/api'
import { CampoImporte, Seccion, Selector, leerImporte, textoImporte } from '../pagos/comun'
import {
  unidades, useBorrarProducto, useCompra, useGuardarProducto, useMovimientosInventario, usePendientes, useProductos,
  useRecuento, type Pendiente, type Producto,
} from './api'
import { Contador, FilaHistorial } from './Existencias'

type Pestana = 'productos' | 'pendientes' | 'historial'

/** Gestión del inventario (tesorería y junta): catálogo, compras, recuentos, lo que deben reponer e historial. */
export function GestionExistencias() {
  const { tiene } = useAuth()
  const [pestana, setPestana] = useState<Pestana>('productos')
  if (!tiene(P.INVENTARIO_GESTIONAR)) return <Navigate to="/existencias" replace />

  return (
    <>
      <Cabecera titulo="Gestionar existencias" volver />
      <main className="mx-auto max-w-lg space-y-5 px-5 pb-8">
        <div className="grid grid-cols-3 gap-1 rounded-2xl bg-tinta-900/6 p-1" role="tablist">
          {([['productos', 'Productos'], ['pendientes', 'Sin reponer'], ['historial', 'Historial']] as const).map(([clave, texto]) => (
            <button key={clave} type="button" role="tab" aria-selected={pestana === clave} onClick={() => setPestana(clave)}
              className={`h-11 rounded-xl text-[14px] font-semibold ${pestana === clave ? 'bg-papel-50 shadow-sm' : 'text-tinta-600'}`}>
              {texto}
            </button>
          ))}
        </div>
        {pestana === 'productos' ? <Productos /> : pestana === 'pendientes' ? <SinReponer /> : <Historial />}
      </main>
    </>
  )
}

// ========== PRODUCTOS ==========

type Hojas = { tipo: 'nuevo' } | { tipo: 'producto'; producto: Producto }

function Productos() {
  const { data, isLoading, isError } = useProductos(true)
  const [hoja, setHoja] = useState<Hojas>()
  const grupos = [...new Set((data ?? []).map((p) => p.grupo).filter(Boolean))] as string[]
  const bajos = (data ?? []).filter((p) => p.activo && p.bajoMinimo)

  return (
    <>
      <Boton bloque icono={<Plus className="size-5" />} onClick={() => setHoja({ tipo: 'nuevo' })}>Nuevo producto</Boton>
      {bajos.length > 0 && (
        <Aviso>Hay que comprar: {bajos.map((p) => `${p.nombre} (quedan ${p.stock})`).join(', ')}.</Aviso>
      )}
      {isLoading ? <Cargando /> : isError ? <Aviso>No se han podido cargar los productos.</Aviso> : !data?.length ? (
        <p className="px-1 text-tinta-500">
          Aún no hay productos. Añade lo que hay en el cuartelillo: bebida, limpieza… Ponle precio a lo que se cobra al gastarlo.
        </p>
      ) : (
        <Tarjeta className="divide-y divide-tinta-900/6 overflow-hidden">
          {data.map((p) => (
            <button key={p.id} type="button" onClick={() => setHoja({ tipo: 'producto', producto: p })}
              className={`flex min-h-16 w-full items-center gap-3 px-4 py-2 text-left active:bg-tinta-900/5 ${p.activo ? '' : 'opacity-55'}`}>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{p.nombre}</span>
                <span className="block truncate text-[13px] text-tinta-500">
                  {[p.grupo, p.precio ? `${euros(p.precio)} / ${p.unidad}` : `${p.unidad}, sin precio`, p.activo ? undefined : 'Desactivado']
                    .filter(Boolean).join(' · ')}
                </span>
              </span>
              <span className={`text-right font-display text-[22px] font-semibold tabular-nums ${p.bajoMinimo ? 'text-alhena-600' : ''}`}>
                {p.stock}
                {p.stockMinimo != null && <span className="block text-[11px] font-sans font-normal text-tinta-500">mín. {p.stockMinimo}</span>}
              </span>
            </button>
          ))}
        </Tarjeta>
      )}

      {hoja?.tipo === 'nuevo' && (
        <Hoja abierta alCerrar={() => setHoja(undefined)} titulo="Nuevo producto">
          <FormProducto grupos={grupos} alTerminar={() => setHoja(undefined)} />
        </Hoja>
      )}
      {hoja?.tipo === 'producto' && (
        <HojaProducto producto={hoja.producto} grupos={grupos} alCerrar={() => setHoja(undefined)} />
      )}
    </>
  )
}

function HojaProducto({ producto: p, grupos, alCerrar }: { producto: Producto; grupos: string[]; alCerrar: () => void }) {
  const [modo, setModo] = useState<'compra' | 'recuento' | 'editar' | 'historial'>(p.activo ? 'compra' : 'editar')
  return (
    <Hoja abierta alCerrar={alCerrar} titulo={p.nombre ?? 'Producto'}>
      <div className="space-y-5">
        <p className="text-[15px] text-tinta-600">
          Hay <strong className="tabular-nums">{unidades(p.stock ?? 0, p.unidad)}</strong>
          {p.precio ? <> · {euros(p.precio)} cada una</> : ' · sin precio'}
        </p>
        <div className="grid grid-cols-4 gap-1 rounded-2xl bg-tinta-900/6 p-1" role="tablist">
          {([['compra', 'Compra'], ['recuento', 'Recuento'], ['editar', 'Editar'], ['historial', 'Historial']] as const).map(([clave, texto]) => (
            <button key={clave} type="button" role="tab" aria-selected={modo === clave} onClick={() => setModo(clave)}
              disabled={!p.activo && (clave === 'compra' || clave === 'recuento')}
              className={`h-10 rounded-xl text-[13px] font-semibold disabled:opacity-30 ${modo === clave ? 'bg-papel-50 shadow-sm' : 'text-tinta-600'}`}>
              {texto}
            </button>
          ))}
        </div>
        {modo === 'compra' ? <FormCompra producto={p} alTerminar={alCerrar} />
          : modo === 'recuento' ? <FormRecuento producto={p} alTerminar={alCerrar} />
          : modo === 'editar' ? <FormProducto producto={p} grupos={grupos} alTerminar={alCerrar} />
          : <HistorialProducto productoId={p.id!} />}
      </div>
    </Hoja>
  )
}

function FormProducto({ producto, grupos, alTerminar }: { producto?: Producto; grupos: string[]; alTerminar: () => void }) {
  const guardar = useGuardarProducto()
  const borrar = useBorrarProducto()
  const [nombre, setNombre] = useState(producto?.nombre ?? '')
  const [unidad, setUnidad] = useState(producto?.unidad ?? 'unidad')
  const [grupo, setGrupo] = useState(producto?.grupo ?? '')
  const [precio, setPrecio] = useState(textoImporte(producto?.precio))
  const [minimo, setMinimo] = useState(producto?.stockMinimo != null ? String(producto.stockMinimo) : '')
  const [inicial, setInicial] = useState('')
  const [activo, setActivo] = useState(producto?.activo ?? true)
  const [confirmarBorrado, setConfirmarBorrado] = useState(false)
  const error = guardar.error ?? borrar.error
  const entero = (t: string) => (t.trim() === '' ? undefined : Number(t))

  return (
    <div className="space-y-4">
      {error && <Aviso>{(error as ErrorApi).message}</Aviso>}
      <Campo etiqueta="Nombre" name="nombre-producto" value={nombre} maxLength={100} onChange={(e) => setNombre(e.target.value)}
        placeholder="Botella de ron" />
      <div className="grid grid-cols-2 gap-3">
        <Campo etiqueta="Unidad" name="unidad" value={unidad} maxLength={30} onChange={(e) => setUnidad(e.target.value)}
          placeholder="botella" />
        <div>
          <Campo etiqueta="Grupo (opcional)" name="grupo" value={grupo} maxLength={50} list="grupos-inventario"
            onChange={(e) => setGrupo(e.target.value)} placeholder="Bebida" />
          <datalist id="grupos-inventario">{grupos.map((g) => <option key={g} value={g} />)}</datalist>
        </div>
      </div>
      <CampoImporte id="precio-producto" valor={precio} alCambiar={setPrecio} etiqueta="Precio por unidad (opcional)"
        ayuda="Con precio, a quien lo gasta se le carga en su cuenta hasta que lo repone. Sin precio, solo se cuentan las existencias." />
      <div className="grid grid-cols-2 gap-3">
        <Campo etiqueta="Mínimo (opcional)" name="minimo" inputMode="numeric" value={minimo}
          onChange={(e) => setMinimo(e.target.value.replace(/\D/g, ''))} placeholder="2" />
        {!producto && (
          <Campo etiqueta="Hay ahora" name="inicial" inputMode="numeric" value={inicial}
            onChange={(e) => setInicial(e.target.value.replace(/\D/g, ''))} placeholder="0" />
        )}
      </div>
      <p className="-mt-2 text-[13px] text-tinta-500">Cuando quedan esas o menos, avisa de que hay que comprar.</p>
      {producto && (
        <label className="flex min-h-12 items-center gap-3">
          <input type="checkbox" checked={activo} onChange={(e) => setActivo(e.target.checked)} className="size-5 accent-tinta-900" />
          <span>
            <span className="block font-semibold">Activo</span>
            <span className="block text-[13px] text-tinta-500">Desmárcalo si ya no se usa: deja de salir a los socios</span>
          </span>
        </label>
      )}
      {producto && <p className="text-[13px] text-tinta-500">Un precio nuevo vale para lo que se gaste a partir de ahora.</p>}
      <Boton bloque disabled={!nombre.trim()} cargando={guardar.isPending}
        onClick={() => guardar.mutate({
          id: producto?.id, nombre, unidad, grupo, precio: leerImporte(precio) || undefined,
          stockMinimo: entero(minimo), activo, stockInicial: producto ? undefined : entero(inicial),
        }, { onSuccess: alTerminar })}>
        Guardar
      </Boton>
      {producto && (confirmarBorrado ? (
        <div className="rounded-2xl bg-alhena-50 p-4">
          <p className="text-[14px]">Solo se puede borrar si nadie lo ha usado todavía. Si ya tiene movimientos, desactívalo.</p>
          <div className="mt-3 flex gap-2">
            <Boton variante="peligro" cargando={borrar.isPending} onClick={() => borrar.mutate(producto.id!, { onSuccess: alTerminar })}>
              Borrar
            </Boton>
            <Boton variante="fantasma" onClick={() => setConfirmarBorrado(false)}>Cancelar</Boton>
          </div>
        </div>
      ) : (
        <Boton variante="fantasma" bloque onClick={() => setConfirmarBorrado(true)}>Borrar producto</Boton>
      ))}
    </div>
  )
}

function FormCompra({ producto: p, alTerminar }: { producto: Producto; alTerminar: () => void }) {
  const compra = useCompra()
  const { data: cuentas } = useCuentas()
  const { data: categorias } = useCategorias()
  const [cantidad, setCantidad] = useState(1)
  const [conGasto, setConGasto] = useState(false)
  const [importe, setImporte] = useState('')
  const [cuentaId, setCuentaId] = useState<number>()
  const [categoriaId, setCategoriaId] = useState<number>()
  const activas = cuentas?.filter((c) => c.activa) ?? []
  const cuenta = cuentaId ?? (activas.find((c) => /caja/i.test(c.nombre ?? '')) ?? activas[0])?.id
  const gastos = categorias?.filter((c) => c.tipo === 'GASTO' && c.activa) ?? []
  const categoria = categoriaId ?? (gastos.find((c) => c.codigo === 'COMIDA_BEBIDA') ?? gastos[0])?.id
  const valor = leerImporte(importe)

  return (
    <div className="space-y-4">
      <p className="text-[14px] text-tinta-600">Lo que ha comprado el local: suma a las existencias.</p>
      <Contador valor={cantidad} alCambiar={setCantidad} unidad={p.unidad} />
      <label className="flex min-h-12 items-center gap-3">
        <input type="checkbox" checked={conGasto} onChange={(e) => setConGasto(e.target.checked)} className="size-5 accent-tinta-900" />
        <span>
          <span className="block font-semibold">Apuntar también el gasto</span>
          <span className="block text-[13px] text-tinta-500">Sale el dinero de una cuenta en tesorería</span>
        </span>
      </label>
      {conGasto && (
        <>
          <CampoImporte id="importe-compra" valor={importe} alCambiar={setImporte} etiqueta="Lo que ha costado (total)" />
          <Selector id="cuenta-compra" etiqueta="Sale de" valor={cuenta} alCambiar={(v) => setCuentaId(Number(v))}>
            {activas.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </Selector>
          <Selector id="categoria-compra" etiqueta="Categoría" valor={categoria} alCambiar={(v) => setCategoriaId(Number(v))}>
            {gastos.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
          </Selector>
        </>
      )}
      {compra.error && <Aviso>{(compra.error as ErrorApi).message}</Aviso>}
      <Boton bloque disabled={conGasto && !valor} cargando={compra.isPending}
        onClick={() => compra.mutate({
          id: p.id!, cantidad,
          ...(conGasto ? { importe: valor, cuentaId: cuenta, categoriaId: categoria } : {}),
        }, { onSuccess: alTerminar })}>
        Apuntar compra de {unidades(cantidad, p.unidad)}
      </Boton>
    </div>
  )
}

function FormRecuento({ producto: p, alTerminar }: { producto: Producto; alTerminar: () => void }) {
  const recuento = useRecuento()
  const [stock, setStock] = useState(Math.max(p.stock ?? 0, 0))
  const [nota, setNota] = useState('')
  const diferencia = stock - (p.stock ?? 0)
  return (
    <div className="space-y-4">
      <p className="text-[14px] text-tinta-600">Cuenta lo que hay de verdad. Las existencias pasan a ser eso.</p>
      <Contador valor={stock} alCambiar={setStock} unidad={p.unidad} minimo={0} />
      <p className="text-center text-[14px] text-tinta-600 tabular-nums">
        {diferencia === 0 ? 'Cuadra con lo apuntado.' : diferencia > 0 ? `Hay ${diferencia} más de lo apuntado.` : `Faltan ${-diferencia} de lo apuntado.`}
      </p>
      <Campo etiqueta="Nota (opcional)" name="nota-recuento" value={nota} maxLength={255} onChange={(e) => setNota(e.target.value)}
        placeholder="Contado el sábado" />
      {recuento.error && <Aviso>{(recuento.error as ErrorApi).message}</Aviso>}
      <Boton bloque cargando={recuento.isPending} onClick={() => recuento.mutate({ id: p.id!, stock, nota }, { onSuccess: alTerminar })}>
        Guardar recuento
      </Boton>
    </div>
  )
}

function HistorialProducto({ productoId }: { productoId: number }) {
  const { data, isLoading } = useMovimientosInventario({ productoId, pageSize: 30 })
  if (isLoading) return <Cargando />
  if (!data?.length) return <p className="text-tinta-500">Sin movimientos.</p>
  return (
    <Tarjeta className="divide-y divide-tinta-900/6 overflow-hidden">
      {data.map((m) => <FilaHistorial key={m.id} m={m} conSocio />)}
    </Tarjeta>
  )
}

// ========== SIN REPONER ==========

function SinReponer() {
  const { data, isLoading, isError } = usePendientes(true)
  if (isLoading) return <Cargando />
  if (isError) return <Aviso>No se ha podido cargar.</Aviso>
  if (!data?.length) return <p className="px-1 text-tinta-500">Nadie tiene nada pendiente de reponer.</p>
  const porSocio = new Map<number, Pendiente[]>()
  for (const p of data) porSocio.set(p.usuarioId!, [...(porSocio.get(p.usuarioId!) ?? []), p])
  const total = data.reduce((t, p) => t + (p.importe ?? 0), 0)
  return (
    <>
      <p className="px-1 text-[14px] text-tinta-600">
        En total, <strong className="tabular-nums">{euros(total)}</strong>. Ya está cargado en la cuenta de cada socio y se le quita al reponerlo.
      </p>
      {[...porSocio].map(([id, filas]) => (
        <Seccion key={id} titulo={`${filas[0].usuarioNombre} · ${euros(filas.reduce((t, f) => t + (f.importe ?? 0), 0))}`}>
          <Tarjeta className="divide-y divide-tinta-900/6 overflow-hidden">
            {filas.map((f) => (
              <div key={f.productoId} className="flex min-h-12 items-center justify-between gap-3 px-4 py-2">
                <span className="truncate">{unidades(f.unidades ?? 0, f.unidad)} · {f.productoNombre}</span>
                <span className="font-semibold tabular-nums">{euros(f.importe)}</span>
              </div>
            ))}
          </Tarjeta>
        </Seccion>
      ))}
    </>
  )
}

// ========== HISTORIAL ==========

function Historial() {
  const { data, isLoading, isError } = useMovimientosInventario({ pageSize: 60 })
  if (isLoading) return <Cargando />
  if (isError) return <Aviso>No se ha podido cargar el historial.</Aviso>
  if (!data?.length) return <p className="px-1 text-tinta-500">Todavía no hay movimientos.</p>
  return (
    <Tarjeta className="divide-y divide-tinta-900/6 overflow-hidden">
      {data.map((m) => <FilaHistorial key={m.id} m={m} conSocio />)}
    </Tarjeta>
  )
}
