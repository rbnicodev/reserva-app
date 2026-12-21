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
import { useBorrarRol, useCapacidades, useGuardarRol, useRoles, type Capacidad, type Rol } from './api'

/** Orden fijo de los roles de serie; los propios, después, por nombre. */
const ORDEN = ['usuario', 'tesorero', 'noticias', 'cuartelero', 'administrador']

export function ordenarRoles(roles: Rol[]) {
  const pos = (r: Rol) => (r.porDefecto ? ORDEN.indexOf(r.nombre ?? '') : ORDEN.length)
  return [...roles].sort((a, b) => pos(a) - pos(b) || (a.titulo ?? '').localeCompare(b.titulo ?? '', 'es'))
}

/** Roles del local: qué permite cada uno. Los perfiles combinan roles. */
export function Roles() {
  const { tiene } = useAuth()
  const { data, isLoading } = useRoles()
  const { data: catalogo } = useCapacidades()
  const [editando, setEditando] = useState<Rol | 'nuevo'>()

  if (!tiene(P.ADMIN_PERFILES)) return <Navigate to="/ajustes" replace />
  const nombreCap = (c: string) => catalogo?.find((x) => x.clave === c)?.nombre ?? c

  return (
    <>
      <Cabecera titulo="Roles" volver accion={
        <button type="button" onClick={() => setEditando('nuevo')}
          className="mb-1 flex h-10 items-center gap-1.5 rounded-full bg-tinta-900 pr-4 pl-3 text-[14px] font-semibold text-papel-50 active:bg-tinta-800">
          <Plus className="size-[18px]" aria-hidden /> Nuevo
        </button>
      } />
      <main className="mx-auto max-w-lg space-y-3 px-5 pb-8">
        <p className="px-1 text-[14px] leading-snug text-tinta-500">
          Un rol es un conjunto de cosas que se pueden hacer. En cada perfil eliges qué roles tiene. Los cambios valen al
          momento para todos los socios con esos perfiles.
        </p>
        {isLoading || !catalogo ? <Cargando /> : ordenarRoles(data ?? []).map((r) => (
          <Tarjeta key={r.id} className="overflow-hidden">
            <button type="button" onClick={() => setEditando(r)} className="block w-full p-4 text-left active:bg-tinta-900/4">
              <span className="flex items-baseline justify-between gap-3">
                <span className="font-display text-[19px] font-semibold">{r.titulo}</span>
                <span className="shrink-0 text-[13px] text-tinta-500">
                  {r.perfiles === 1 ? 'En 1 perfil' : `En ${r.perfiles ?? 0} perfiles`}
                </span>
              </span>
              {r.descripcion && <span className="mt-0.5 block text-[14px] leading-snug text-tinta-600">{r.descripcion}</span>}
              <span className="mt-2.5 flex flex-wrap gap-1.5">
                {visibles(r.capacidades ?? [], catalogo).map((c) => (
                  <Etiqueta key={c} tono="bg-papel-200 text-tinta-700">{nombreCap(c)}</Etiqueta>
                ))}
                {!r.porDefecto && <Etiqueta tono="bg-azafran-200 text-azafran-700">Propio</Etiqueta>}
              </span>
            </button>
          </Tarjeta>
        ))}
      </main>
      <Hoja abierta={editando != null} alCerrar={() => setEditando(undefined)}
        titulo={editando === 'nuevo' ? 'Nuevo rol' : (editando?.titulo ?? '')}>
        {editando && catalogo && (
          <Editor rol={editando === 'nuevo' ? undefined : editando} catalogo={catalogo} alTerminar={() => setEditando(undefined)} />
        )}
      </Hoja>
    </>
  )
}

/** Capacidades sin las que ya van dentro de otra marcada (para no repetir «Ver…» junto a «Gestionar…»). */
function visibles(claves: string[], catalogo: Capacidad[]) {
  return claves.filter((c) => !incluidaEnOtras(c, new Set(claves), catalogo))
}

function incluidaEnOtras(clave: string, marcadas: Set<string>, catalogo: Capacidad[]) {
  const propia = catalogo.find((c) => c.clave === clave)
  if (!propia) return false
  const otros = new Set(catalogo.filter((c) => c.clave !== clave && marcadas.has(c.clave!)).flatMap((c) => c.permisos ?? []))
  return (propia.permisos ?? []).every((p) => otros.has(p))
}

function Editor({ rol, catalogo, alTerminar }: { rol?: Rol; catalogo: Capacidad[]; alTerminar: () => void }) {
  const guardar = useGuardarRol()
  const borrar = useBorrarRol()
  const [nombre, setNombre] = useState(rol?.porDefecto ? (rol.titulo ?? '') : (rol?.nombre ?? ''))
  const [descripcion, setDescripcion] = useState(rol?.descripcion ?? '')
  const [marcadas, setMarcadas] = useState<Set<string>>(new Set(rol?.capacidades ?? []))
  const error = (guardar.error ?? borrar.error) as ErrorApi | null
  const secciones = [...new Set(catalogo.map((c) => c.seccion!))]

  function alternar(clave: string) {
    const s = new Set(marcadas)
    if (s.has(clave)) s.delete(clave)
    else s.add(clave)
    setMarcadas(s)
  }

  return (
    <div className="space-y-4">
      {rol?.porDefecto ? (
        <p className="rounded-2xl bg-papel-200/60 px-4 py-3 text-[14px] leading-snug text-tinta-600">
          Rol de serie: puedes cambiar lo que permite, pero no su nombre ni borrarlo.
        </p>
      ) : (
        <Campo etiqueta="Nombre" name="nombreRol" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Reservas" />
      )}
      <Campo etiqueta="Descripción" name="descripcionRol" value={descripcion} onChange={(e) => setDescripcion(e.target.value)}
        placeholder="Opcional" />
      {secciones.map((seccion) => (
        <fieldset key={seccion}>
          <legend className="mb-1.5 text-[13px] font-semibold text-tinta-700">{seccion}</legend>
          <div className="divide-y divide-tinta-900/6 overflow-hidden rounded-2xl bg-papel-50 ring-1 ring-tinta-900/8">
            {catalogo.filter((c) => c.seccion === seccion).map((c) => {
              const incluida = incluidaEnOtras(c.clave!, marcadas, catalogo)
              const marcada = incluida || marcadas.has(c.clave!)
              return (
                <button key={c.clave} type="button" role="checkbox" aria-checked={marcada} disabled={incluida && !marcadas.has(c.clave!)}
                  onClick={() => alternar(c.clave!)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-tinta-900/4 disabled:active:bg-transparent">
                  <span className={`grid size-6 shrink-0 place-items-center rounded-lg ring-1 ring-inset
                    ${marcada ? 'bg-tinta-900 text-papel-50 ring-tinta-900' : 'ring-tinta-900/20'} ${incluida ? 'opacity-45' : ''}`}>
                    {marcada && <Check className="size-4" strokeWidth={3} aria-hidden />}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold">{c.nombre}</span>
                    <span className="block text-[13px] leading-snug text-tinta-500">
                      {incluida ? 'Ya va incluido en otra opción marcada' : c.detalle}
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
        </fieldset>
      ))}
      {error && <Aviso>{error.message}</Aviso>}
      <Boton bloque cargando={guardar.isPending} disabled={!rol?.porDefecto && !nombre.trim()}
        onClick={() => guardar.mutate(
          { id: rol?.id, datos: { nombre: rol?.porDefecto ? undefined : nombre, descripcion, capacidades: [...marcadas] } },
          { onSuccess: alTerminar },
        )}>
        {rol ? 'Guardar' : 'Crear rol'}
      </Boton>
      {rol && !rol.porDefecto && (
        <Boton variante="fantasma" bloque className="!text-alhena-600" icono={<Trash2 className="size-5" />}
          cargando={borrar.isPending} onClick={() => borrar.mutate(rol.id!, { onSuccess: alTerminar })}>
          Borrar rol
        </Boton>
      )}
    </div>
  )
}
