import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { ChevronRight, Pencil, Plus, Trash2 } from 'lucide-react'
import { ErrorApi } from '../../api/cliente'
import { useAuth } from '../../auth/AuthProvider'
import { P } from '../../auth/permisos'
import { Cabecera } from '../../componentes/Cabecera'
import { Hoja } from '../../componentes/Hoja'
import { Aviso, Boton, Campo, Cargando, Tarjeta } from '../../componentes/ui'
import { euros } from '../../lib/dinero'
import { fechaLarga, hoy, hora, sumarDias } from '../../lib/fechas'
import {
  useBorrarPrograma, useBorrarTurno, useGuardarPrograma, useGuardarTurno, useProgramas, useProximos, useTurnosDePrograma,
  type Programa as TipoPrograma, type TurnoPrograma,
} from './api'

/** Un programa con sus turnos día a día: estado del menú de cada uno, y turnos sueltos para añadir, mover o quitar. */
export function Programa() {
  const id = Number(useParams().id)
  const { tiene } = useAuth()
  const { data: programas, isLoading } = useProgramas()
  const { data: turnos } = useTurnosDePrograma(id)
  const { data: proximos } = useProximos()
  const [editandoPrograma, setEditandoPrograma] = useState(false)
  const [turno, setTurno] = useState<Partial<TurnoPrograma>>()

  if (!tiene(P.MESAS_GESTIONAR)) return <Navigate to="/mesas" replace />
  if (isLoading) return <Cargando />
  const programa = programas?.find((p) => p.id === id)
  if (!programa) return <Navigate to="/mesas/programas" replace />

  const porDia = new Map<string, TurnoPrograma[]>()
  for (const t of turnos ?? []) porDia.set(t.fecha!, [...(porDia.get(t.fecha!) ?? []), t])

  return (
    <>
      <Cabecera
        titulo={programa.nombre ?? 'Programa'}
        volver
        accion={
          <button type="button" aria-label="Editar programa" onClick={() => setEditandoPrograma(true)}
            className="-mr-2 grid size-11 place-items-center rounded-full active:bg-tinta-900/5">
            <Pencil className="size-5" aria-hidden />
          </button>
        }
      />
      <main className="mx-auto max-w-lg space-y-6 px-5 pb-8">
        {!turnos ? (
          <Cargando />
        ) : (
          [...porDia].map(([dia, lista]) => (
            <section key={dia}>
              <h2 className="mb-2 px-1 font-sans text-[12px] font-bold tracking-[0.14em] text-tinta-500 uppercase">{fechaLarga(dia)}</h2>
              <Tarjeta className="divide-y divide-tinta-900/6 overflow-hidden">
                {lista.map((t) => {
                  const estado = proximos?.find((x) => x.id === t.id)
                  const pasado = !estado
                  const sinMenu = estado && !estado.platos
                  return (
                    <div key={t.id} className={`flex items-center ${pasado ? 'opacity-50' : ''}`}>
                      <Link to={pasado ? '#' : `/mesas/turno/${t.id}`} aria-disabled={pasado}
                        className="flex min-h-16 min-w-0 flex-1 items-center gap-3 py-3 pl-5 active:bg-tinta-900/4">
                        <span className="w-12 shrink-0 font-semibold tabular-nums text-tinta-600">{hora(t.horaInicio)}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold">{t.nombre}</span>
                          <span className={`block text-[13px] ${sinMenu ? 'font-semibold text-alhena-600' : 'text-tinta-500'}`}>
                            {pasado
                              ? 'Ya ha pasado'
                              : sinMenu
                                ? 'Falta el menú'
                                : `${euros(estado.precioAdulto)} · ${estado.platos} platos · ${estado.adultosOcupados}/${estado.adultosAforo}`}
                          </span>
                        </span>
                        {!pasado && <ChevronRight className="size-5 text-tinta-300" aria-hidden />}
                      </Link>
                      {!pasado && (
                        <button type="button" aria-label={`Editar ${t.nombre}`} onClick={() => setTurno(t)}
                          className="grid size-14 shrink-0 place-items-center text-tinta-400 active:bg-tinta-900/4">
                          <Pencil className="size-4" aria-hidden />
                        </button>
                      )}
                    </div>
                  )
                })}
              </Tarjeta>
            </section>
          ))
        )}

        <Boton variante="secundario" bloque icono={<Plus className="size-5" aria-hidden />}
          onClick={() => setTurno({ fecha: programa.fechaInicio! < hoy() ? sumarDias(hoy(), 1) : programa.fechaInicio })}>
          Añadir turno
        </Boton>
      </main>

      <Hoja abierta={editandoPrograma} alCerrar={() => setEditandoPrograma(false)} titulo="Programa">
        {editandoPrograma && <FormPrograma programa={programa} alCerrar={() => setEditandoPrograma(false)} />}
      </Hoja>
      <Hoja abierta={turno !== undefined} alCerrar={() => setTurno(undefined)} titulo={turno?.id ? 'Editar turno' : 'Nuevo turno'}>
        {turno && <FormTurno key={turno.id ?? 'nuevo'} programaId={id} turno={turno} alCerrar={() => setTurno(undefined)} />}
      </Hoja>
    </>
  )
}

function FormPrograma({ programa, alCerrar }: { programa: TipoPrograma; alCerrar: () => void }) {
  const navigate = useNavigate()
  const [nombre, setNombre] = useState(programa.nombre ?? '')
  const [inicio, setInicio] = useState(programa.fechaInicio!)
  const [confirmar, setConfirmar] = useState(false)
  const guardar = useGuardarPrograma()
  const borrar = useBorrarPrograma()
  const error = guardar.error ?? borrar.error

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        guardar.mutate({ id: programa.id, nombre: nombre.trim(), fechaInicio: inicio }, { onSuccess: alCerrar })
      }}
    >
      {error && <Aviso>{error instanceof ErrorApi ? error.message : 'Algo ha ido mal.'}</Aviso>}
      <Campo etiqueta="Nombre" name="nombre-programa" value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={120} />
      <Campo etiqueta="Primer día" name="inicio-programa" type="date" value={inicio} onChange={(e) => setInicio(e.target.value)}
        ayuda={inicio !== programa.fechaInicio ? 'Todos los turnos se moverán los mismos días.' : undefined} />
      <Boton type="submit" bloque disabled={!nombre.trim() || !inicio} cargando={guardar.isPending}>Guardar</Boton>
      {confirmar ? (
        <div className="space-y-3 rounded-2xl bg-alhena-50 p-4">
          <p className="text-[15px] text-alhena-600">Se borrará el programa con todos sus turnos y menús. Solo es posible si nadie ha reservado.</p>
          <div className="grid grid-cols-2 gap-3">
            <Boton type="button" variante="secundario" onClick={() => setConfirmar(false)}>Mantener</Boton>
            <Boton type="button" variante="peligro" cargando={borrar.isPending}
              onClick={() => borrar.mutate(programa.id!, { onSuccess: () => navigate('/mesas/programas', { replace: true }) })}>
              Borrar
            </Boton>
          </div>
        </div>
      ) : (
        <Boton type="button" variante="fantasma" bloque className="!text-alhena-600"
          icono={<Trash2 className="size-4" aria-hidden />} onClick={() => setConfirmar(true)}>
          Borrar programa
        </Boton>
      )}
    </form>
  )
}

function FormTurno({ programaId, turno, alCerrar }: { programaId: number; turno: Partial<TurnoPrograma>; alCerrar: () => void }) {
  const [nombre, setNombre] = useState(turno.nombre ?? '')
  const [fecha, setFecha] = useState(turno.fecha ?? sumarDias(hoy(), 1))
  const [horaInicio, setHoraInicio] = useState(hora(turno.horaInicio) || '21:00')
  const guardar = useGuardarTurno(programaId)
  const borrar = useBorrarTurno()
  const error = guardar.error ?? borrar.error

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        guardar.mutate({ id: turno.id, nombre: nombre.trim(), fecha, horaInicio: `${horaInicio}:00` }, { onSuccess: alCerrar })
      }}
    >
      {error && <Aviso>{error instanceof ErrorApi ? error.message : 'Algo ha ido mal.'}</Aviso>}
      <Campo etiqueta="Nombre" name="nombre-turno" placeholder="Cena de gala" value={nombre}
        onChange={(e) => setNombre(e.target.value)} maxLength={120} />
      <div className="grid grid-cols-[1.4fr_1fr] gap-3">
        <Campo etiqueta="Día" name="fecha-turno" type="date" min={hoy()} value={fecha} onChange={(e) => setFecha(e.target.value)} />
        <Campo etiqueta="Hora" name="hora-turno" type="time" value={horaInicio} onChange={(e) => setHoraInicio(e.target.value)} />
      </div>
      {!turno.id && <p className="text-[13px] text-tinta-500">Se crea con el menú vacío: luego puedes copiarlo de otro turno.</p>}
      <Boton type="submit" bloque disabled={!nombre.trim() || !fecha || !horaInicio} cargando={guardar.isPending}>
        {turno.id ? 'Guardar' : 'Añadir turno'}
      </Boton>
      {turno.id && (
        <Boton type="button" variante="fantasma" bloque className="!text-alhena-600" cargando={borrar.isPending}
          icono={<Trash2 className="size-4" aria-hidden />}
          onClick={() => borrar.mutate(turno.id!, { onSuccess: alCerrar })}>
          Quitar turno
        </Boton>
      )}
    </form>
  )
}
