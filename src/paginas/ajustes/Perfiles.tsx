import { useState } from 'react'
import { Navigate } from 'react-router'
import { Check, Plus, Trash2 } from 'lucide-react'
import { useAuth } from '../../auth/AuthProvider'
import { P } from '../../auth/permisos'
import { ErrorApi } from '../../api/cliente'
import { Cabecera } from '../../componentes/Cabecera'
import { Hoja } from '../../componentes/Hoja'
import { Aviso, Boton, Campo, Cargando, Tarjeta } from '../../componentes/ui'
import { Etiqueta } from '../pagos/comun'
import { useBorrarPerfil, useGuardarPerfil, usePerfilesLocal, type Perfil } from './api'

const FUNCIONES: { clave: string; nombre: string; detalle: string }[] = [
  { clave: 'usuario', nombre: 'Socio', detalle: 'Reservar el local y mesas, leer el tablón y ver su cuenta.' },
  { clave: 'tesorero', nombre: 'Tesorería', detalle: 'Llevar las cuentas: cobros, gastos, cuotas y saldos.' },
  { clave: 'noticias', nombre: 'Tablón', detalle: 'Publicar, editar y fijar avisos.' },
  { clave: 'cuartelero', nombre: 'Cuartelero', detalle: 'Menús, precios, turnos y reservas de mesa de todos.' },
  { clave: 'administrador', nombre: 'Administración', detalle: 'Todo lo anterior, más aprobar reservas, socios, perfiles y ajustes del local.' },
]
const nombreFuncion = (c: string) => FUNCIONES.find((f) => f.clave === c)?.nombre ?? c

/** Perfiles del local: cada uno es una combinación de funciones. */
export function Perfiles() {
  const { tiene } = useAuth()
  const { data, isLoading } = usePerfilesLocal()
  const [editando, setEditando] = useState<Perfil | 'nuevo'>()

  if (!tiene(P.ADMIN_PERFILES)) return <Navigate to="/ajustes" replace />

  // Del más completo al más básico
  const orden = (p: Perfil) => (p.funciones?.includes('administrador') ? 99 : (p.funciones?.length ?? 0))
  const lista = [...(data ?? [])].sort((a, b) => orden(b) - orden(a) || (a.nombre ?? '').localeCompare(b.nombre ?? '', 'es'))

  return (
    <>
      <Cabecera titulo="Perfiles" volver accion={
        <button type="button" onClick={() => setEditando('nuevo')}
          className="mb-1 flex h-10 items-center gap-1.5 rounded-full bg-tinta-900 pr-4 pl-3 text-[14px] font-semibold text-papel-50 active:bg-tinta-800">
          <Plus className="size-[18px]" aria-hidden /> Nuevo
        </button>
      } />
      <main className="mx-auto max-w-lg space-y-3 px-5 pb-8">
        <p className="px-1 text-[14px] text-tinta-500">
          Cada socio tiene un perfil. Los cambios se aplican la próxima vez que abran la app.
        </p>
        {isLoading ? <Cargando /> : lista.map((p) => (
          <Tarjeta key={p.id} className="overflow-hidden">
            <button type="button" onClick={() => setEditando(p)} className="block w-full p-4 text-left active:bg-tinta-900/4">
              <span className="flex items-baseline justify-between gap-3">
                <span className="font-display text-[19px] font-semibold">{p.nombre}</span>
                <span className="shrink-0 text-[13px] text-tinta-500">
                  {p.usuarios === 1 ? '1 socio' : `${p.usuarios ?? 0} socios`}
                </span>
              </span>
              {p.descripcion && <span className="mt-0.5 block text-[14px] text-tinta-600">{p.descripcion}</span>}
              <span className="mt-2.5 flex flex-wrap gap-1.5">
                {(p.funciones?.includes('administrador') ? ['administrador'] : p.funciones ?? []).map((f) => (
                  <Etiqueta key={f} tono={f === 'administrador' ? 'bg-tinta-900 text-azafran-300' : f === 'usuario'
                    ? 'bg-papel-200 text-tinta-700' : 'bg-azafran-200 text-azafran-700'}>{nombreFuncion(f)}</Etiqueta>
                ))}
              </span>
            </button>
          </Tarjeta>
        ))}
      </main>
      <Hoja abierta={editando != null} alCerrar={() => setEditando(undefined)}
        titulo={editando === 'nuevo' ? 'Nuevo perfil' : (editando?.nombre ?? '')}>
        {editando && <Editor perfil={editando === 'nuevo' ? undefined : editando} alTerminar={() => setEditando(undefined)} />}
      </Hoja>
    </>
  )
}

function Editor({ perfil, alTerminar }: { perfil?: Perfil; alTerminar: () => void }) {
  const guardar = useGuardarPerfil()
  const borrar = useBorrarPerfil()
  const [nombre, setNombre] = useState(perfil?.nombre ?? '')
  const [descripcion, setDescripcion] = useState(perfil?.descripcion ?? '')
  const [funciones, setFunciones] = useState<Set<string>>(new Set(perfil?.funciones ?? ['usuario']))
  const admin = funciones.has('administrador')
  const error = (guardar.error ?? borrar.error) as ErrorApi | null

  function alternar(clave: string) {
    if (clave === 'usuario') return
    const s = new Set(funciones)
    if (s.has(clave)) s.delete(clave)
    else s.add(clave)
    s.add('usuario')
    setFunciones(s)
  }

  return (
    <div className="space-y-4">
      <Campo etiqueta="Nombre" name="nombrePerfil" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Presidencia" />
      <Campo etiqueta="Descripción" name="descripcionPerfil" value={descripcion} onChange={(e) => setDescripcion(e.target.value)}
        placeholder="Opcional" />
      <fieldset>
        <legend className="mb-1.5 text-[13px] font-semibold text-tinta-700">Puede…</legend>
        <div className="divide-y divide-tinta-900/6 overflow-hidden rounded-2xl bg-papel-50 ring-1 ring-tinta-900/8">
          {FUNCIONES.map((f) => {
            const marcada = admin || funciones.has(f.clave)
            const fija = f.clave === 'usuario' || (admin && f.clave !== 'administrador')
            return (
              <button key={f.clave} type="button" role="checkbox" aria-checked={marcada} disabled={fija}
                onClick={() => alternar(f.clave)}
                className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-tinta-900/4 disabled:active:bg-transparent">
                <span className={`grid size-6 shrink-0 place-items-center rounded-lg ring-1 ring-inset
                  ${marcada ? 'bg-tinta-900 text-papel-50 ring-tinta-900' : 'ring-tinta-900/20'} ${fija ? 'opacity-45' : ''}`}>
                  {marcada && <Check className="size-4" strokeWidth={3} aria-hidden />}
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold">{f.nombre}</span>
                  <span className="block text-[13px] leading-snug text-tinta-500">{f.detalle}</span>
                </span>
              </button>
            )
          })}
        </div>
      </fieldset>
      {error && <Aviso>{error.message}</Aviso>}
      <Boton bloque cargando={guardar.isPending} disabled={!nombre.trim()}
        onClick={() => guardar.mutate(
          { id: perfil?.id, datos: { nombre, descripcion, funciones: admin ? ['administrador'] : [...funciones] } },
          { onSuccess: alTerminar },
        )}>
        {perfil ? 'Guardar' : 'Crear perfil'}
      </Boton>
      {perfil && !perfil.esSistema && (
        <Boton variante="fantasma" bloque className="!text-alhena-600" icono={<Trash2 className="size-5" />}
          cargando={borrar.isPending} onClick={() => borrar.mutate(perfil.id!, { onSuccess: alTerminar })}>
          Borrar perfil
        </Boton>
      )}
    </div>
  )
}
