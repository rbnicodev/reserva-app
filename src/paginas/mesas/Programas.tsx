import { useState } from 'react'
import { Link, Navigate } from 'react-router'
import { CalendarPlus, ChevronRight, Plus, Trash2 } from 'lucide-react'
import { ErrorApi } from '../../api/cliente'
import { useAuth } from '../../auth/AuthProvider'
import { P } from '../../auth/permisos'
import { Cabecera } from '../../componentes/Cabecera'
import { Hoja } from '../../componentes/Hoja'
import { Aviso, Boton, Campo, Cargando, Tarjeta } from '../../componentes/ui'
import { diaSemanaCorto, fechaLarga, hoy, hora, mesCorto, sumarDias, deDia } from '../../lib/fechas'
import {
  useGuardarPlantilla, useGuardarPrograma, usePlantillas, useProgramas, useQuitarPlantilla,
  type Plantilla, type Programa,
} from './api'

/** Gestión del cuartelero: programas (fiestas) y la semana tipo con la que se generan sus turnos. */
export function Programas() {
  const { tiene } = useAuth()
  const { data: programas, isLoading } = useProgramas()
  const { data: plantillas } = usePlantillas()
  const [creando, setCreando] = useState(false)

  if (!tiene(P.MESAS_GESTIONAR)) return <Navigate to="/mesas" replace />

  const activas = (plantillas ?? []).filter((p) => p.activo)
  // Un programa se considera pasado cuando su última plantilla ya ha pasado (aprox.: inicio + días de la semana tipo)
  const duracion = Math.max(0, ...activas.map((p) => p.diasDesdeInicio ?? 0))
  const vigentes = (programas ?? []).filter((p) => sumarDias(p.fechaInicio!, duracion + 7) >= hoy())
  const pasados = (programas ?? []).filter((p) => !vigentes.includes(p))

  return (
    <>
      <Cabecera titulo="Programas" volver />
      <main className="mx-auto max-w-lg space-y-7 px-5 pb-8">
        <p className="-mt-1 text-[15px] text-tinta-600">
          Cada programa (unas fiestas, una semana de comidas…) crea sus turnos a partir de la semana tipo. Luego puedes
          añadir, mover o quitar turnos sueltos.
        </p>

        <Boton bloque icono={<CalendarPlus className="size-5" aria-hidden />} onClick={() => setCreando(true)}>
          Nuevo programa
        </Boton>

        {isLoading ? (
          <Cargando />
        ) : (
          <>
            <ListaProgramas titulo="Programas" programas={vigentes} vacio="No hay programas en marcha." />
            {pasados.length > 0 && <ListaProgramas titulo="Anteriores" programas={pasados} />}
          </>
        )}

        <SemanaTipo plantillas={activas} />
      </main>

      <NuevoPrograma abierta={creando} alCerrar={() => setCreando(false)} plantillas={activas} />
    </>
  )
}

function ListaProgramas({ titulo, programas, vacio }: { titulo: string; programas: Programa[]; vacio?: string }) {
  return (
    <section>
      <h2 className="mb-3 px-1 font-sans text-[12px] font-bold tracking-[0.14em] text-tinta-500 uppercase">{titulo}</h2>
      {programas.length === 0 ? (
        <p className="px-1 text-tinta-500">{vacio}</p>
      ) : (
        <Tarjeta className="divide-y divide-tinta-900/6 overflow-hidden">
          {programas.map((p) => (
            <Link
              key={p.id}
              to={`/mesas/programas/${p.id}`}
              className="flex min-h-16 items-center gap-4 px-5 py-3 active:bg-tinta-900/4"
            >
              <span className="grid w-11 shrink-0 text-center leading-none">
                <span className="font-display text-[22px] font-semibold">{deDia(p.fechaInicio!).getDate()}</span>
                <span className="mt-0.5 text-[11px] font-bold text-tinta-500 uppercase">{mesCorto(p.fechaInicio!)}</span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{p.nombre}</span>
                <span className="block text-[14px] text-tinta-500">Empieza el {fechaLarga(p.fechaInicio!).toLowerCase()}</span>
              </span>
              <ChevronRight className="size-5 text-tinta-300" aria-hidden />
            </Link>
          ))}
        </Tarjeta>
      )}
    </section>
  )
}

function NuevoPrograma({ abierta, alCerrar, plantillas }: { abierta: boolean; alCerrar: () => void; plantillas: Plantilla[] }) {
  const [nombre, setNombre] = useState('')
  const [inicio, setInicio] = useState(sumarDias(hoy(), 7))
  const guardar = useGuardarPrograma()
  const valido = nombre.trim() && inicio > hoy() && plantillas.length > 0

  return (
    <Hoja abierta={abierta} alCerrar={alCerrar} titulo="Nuevo programa">
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          guardar.mutate({ nombre: nombre.trim(), fechaInicio: inicio }, {
            onSuccess: () => {
              setNombre('')
              alCerrar()
            },
          })
        }}
      >
        {guardar.error && <Aviso>{guardar.error instanceof ErrorApi ? guardar.error.message : 'No se ha podido crear.'}</Aviso>}
        <Campo etiqueta="Nombre" name="nombre-programa" placeholder="Moros y Cristianos 2027" value={nombre}
          onChange={(e) => setNombre(e.target.value)} maxLength={120} />
        <Campo etiqueta="Primer día" name="inicio-programa" type="date" min={sumarDias(hoy(), 1)} value={inicio}
          onChange={(e) => setInicio(e.target.value)} />

        {plantillas.length === 0 ? (
          <Aviso>La semana tipo está vacía: añade antes los turnos que se repiten cada año.</Aviso>
        ) : (
          <div>
            <p className="mb-1.5 text-[13px] font-semibold text-tinta-700">Se crearán estos turnos</p>
            <ul className="max-h-[34dvh] divide-y divide-tinta-900/6 overflow-y-auto rounded-2xl bg-papel-50 ring-1 ring-tinta-900/8">
              {plantillas.map((p) => {
                const dia = sumarDias(inicio, p.diasDesdeInicio ?? 0)
                return (
                  <li key={p.id} className="flex items-center gap-3 px-4 py-2.5 text-[15px]">
                    <span className="w-16 shrink-0 text-[13px] font-semibold text-tinta-500 capitalize">
                      {diaSemanaCorto(dia)} {deDia(dia).getDate()}
                    </span>
                    <span className="flex-1 font-semibold">{p.nombre}</span>
                    <span className="text-tinta-500 tabular-nums">{hora(p.horaInicio)}</span>
                  </li>
                )
              })}
            </ul>
          </div>
        )}
        <Boton type="submit" bloque disabled={!valido} cargando={guardar.isPending}>Crear programa</Boton>
      </form>
    </Hoja>
  )
}

/** Turnos que se repiten en cada programa: «día 1, Jueves cena, 21:00». */
function SemanaTipo({ plantillas }: { plantillas: Plantilla[] }) {
  const [editando, setEditando] = useState<Partial<Plantilla>>()
  const ordenadas = [...plantillas].sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0))

  return (
    <section>
      <div className="mb-3 flex items-end justify-between px-1">
        <h2 className="font-sans text-[12px] font-bold tracking-[0.14em] text-tinta-500 uppercase">Semana tipo</h2>
        <button
          type="button"
          onClick={() => setEditando({})}
          className="-my-2 flex min-h-11 items-center gap-1 text-[15px] font-semibold text-azafran-700"
        >
          <Plus className="size-5" aria-hidden /> Añadir
        </button>
      </div>
      <Tarjeta className="divide-y divide-tinta-900/6 overflow-hidden">
        {ordenadas.length === 0 && <p className="px-5 py-4 text-tinta-500">Sin turnos.</p>}
        {ordenadas.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setEditando(p)}
            className="flex min-h-14 w-full items-center gap-3 px-5 py-3 text-left active:bg-tinta-900/4"
          >
            <span className="w-14 shrink-0 text-[13px] font-bold text-tinta-500">Día {(p.diasDesdeInicio ?? 0) + 1}</span>
            <span className="flex-1 font-semibold">{p.nombre}</span>
            <span className="text-tinta-500 tabular-nums">{hora(p.horaInicio)}</span>
          </button>
        ))}
      </Tarjeta>
      <p className="mt-2 px-1 text-[13px] text-tinta-500">Los cambios se aplican a los programas que crees a partir de ahora.</p>

      <Hoja abierta={editando !== undefined} alCerrar={() => setEditando(undefined)}
        titulo={editando?.id ? 'Editar turno tipo' : 'Nuevo turno tipo'}>
        {editando && (
          <FormPlantilla
            key={editando.id ?? 'nueva'}
            plantilla={editando}
            siguienteOrden={Math.max(0, ...plantillas.map((p) => p.orden ?? 0)) + 1}
            alCerrar={() => setEditando(undefined)}
          />
        )}
      </Hoja>
    </section>
  )
}

function FormPlantilla({ plantilla, siguienteOrden, alCerrar }: {
  plantilla: Partial<Plantilla>
  siguienteOrden: number
  alCerrar: () => void
}) {
  const [nombre, setNombre] = useState(plantilla.nombre ?? '')
  const [dia, setDia] = useState(String((plantilla.diasDesdeInicio ?? 0) + 1))
  const [horaInicio, setHoraInicio] = useState(hora(plantilla.horaInicio) || '14:00')
  const guardar = useGuardarPlantilla()
  const quitar = useQuitarPlantilla()
  const error = guardar.error ?? quitar.error
  const numDia = Number(dia)

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        guardar.mutate({
          id: plantilla.id,
          nombre: nombre.trim(),
          orden: plantilla.orden ?? siguienteOrden,
          diasDesdeInicio: numDia - 1,
          horaInicio: `${horaInicio}:00`,
        }, { onSuccess: alCerrar })
      }}
    >
      {error && <Aviso>{error instanceof ErrorApi ? error.message : 'Algo ha ido mal.'}</Aviso>}
      <Campo etiqueta="Nombre" name="nombre-plantilla" placeholder="Viernes comida" value={nombre}
        onChange={(e) => setNombre(e.target.value)} maxLength={120} />
      <div className="grid grid-cols-2 gap-3">
        <Campo etiqueta="Día del programa" name="dia-plantilla" type="number" inputMode="numeric" min={1} max={30}
          value={dia} onChange={(e) => setDia(e.target.value)} ayuda="1 = el primer día" />
        <Campo etiqueta="Hora" name="hora-plantilla" type="time" value={horaInicio} onChange={(e) => setHoraInicio(e.target.value)} />
      </div>
      <Boton type="submit" bloque disabled={!nombre.trim() || !(numDia >= 1) || !horaInicio} cargando={guardar.isPending}>
        Guardar
      </Boton>
      {plantilla.id && (
        <Boton
          type="button"
          variante="fantasma"
          bloque
          className="!text-alhena-600"
          icono={<Trash2 className="size-4" aria-hidden />}
          cargando={quitar.isPending}
          onClick={() => quitar.mutate(plantilla.id!, { onSuccess: alCerrar })}
        >
          Quitar de la semana tipo
        </Boton>
      )}
    </form>
  )
}
