import { useEffect, useState, type ReactNode } from 'react'
import { Navigate } from 'react-router'
import { Minus, Plus } from 'lucide-react'
import { useAuth } from '../../auth/AuthProvider'
import { P } from '../../auth/permisos'
import { Cabecera } from '../../componentes/Cabecera'
import { Aviso, Boton, Cargando, Tarjeta } from '../../componentes/ui'
import { BarraAccion, Seccion } from '../pagos/comun'
import { useGuardarParametros, useParametros } from './api'

export type Norma = {
  clave: string
  titulo: string
  ayuda: string
  /** Valores por los que saltan − y +; sin ellos el número se escribe y los botones suman de uno en uno. */
  valores?: number[]
  maximo: number
  /** Por defecto 0; −1 suele significar «desactivado». */
  minimo?: number
  mostrar: (n: number) => string
}

const PLAZOS = [0, 1, 2, 3, 4, 6, 8, 12, 18, 24, 36, 48, 72, 96, 120, 168, 240, 336]

const horas = (n: number) => (n === 0 ? 'Sin plazo' : n % 24 === 0 ? `${n / 24} ${n === 24 ? 'día' : 'días'} antes` : `${n} h antes`)

export type GrupoNormas = { titulo: string; normas: Norma[] }

export const GRUPOS: GrupoNormas[] = [
  {
    titulo: 'Mesas',
    normas: [
      { clave: 'mesas.aforo_adultos_por_turno', titulo: 'Adultos por turno', ayuda: 'Plazas en cada comida o cena. Vacío: sin límite.',
        maximo: 999, mostrar: (n) => (n === 0 ? 'Sin límite' : `${n}`) },
      { clave: 'mesas.aforo_ninos_por_turno', titulo: 'Niños por turno', ayuda: 'Aparte de los adultos. Vacío: sin límite.',
        maximo: 999, mostrar: (n) => (n === 0 ? 'Sin límite' : `${n}`) },
      { clave: 'mesas.horas_limite_edicion', titulo: 'Cambiar una reserva', ayuda: 'Hasta cuándo puede el socio cambiarla.',
        valores: PLAZOS, maximo: 336, mostrar: horas },
      { clave: 'mesas.horas_limite_borrado', titulo: 'Anular una reserva', ayuda: 'Hasta cuándo puede el socio anularla.',
        valores: PLAZOS, maximo: 336, mostrar: horas },
    ],
  },
  {
    titulo: 'Reservas del local',
    normas: [
      { clave: 'reservas.dias_recordatorio_limpieza', titulo: 'Recordatorio de limpieza',
        ayuda: 'Email a quien reservó para dejar el local limpio, recogido y con las existencias repuestas.',
        valores: [-1, 0, 1, 2, 3, 4, 5, 7], minimo: -1, maximo: 7,
        mostrar: (n) => (n < 0 ? 'No se envía' : n === 0 ? 'El mismo día' : n === 1 ? 'Al día siguiente' : `A los ${n} días`) },
    ],
  },
  {
    titulo: 'Acceso',
    normas: [
      { clave: 'usuarios.horas_validez_enlace_contrasena', titulo: 'Validez del email de acceso',
        ayuda: 'Tiempo para usar el enlace de alta o de recuperar contraseña.', valores: [24, 48, 72, 168, 336, 720], maximo: 720,
        mostrar: (n) => (n < 24 ? `${n} h` : `${Math.round(n / 24)} ${n === 24 ? 'día' : 'días'}`) },
    ],
  },
]

/** Normas del local con textos de andar por casa y botones − / + en lugar de claves técnicas. */
export function Normas() {
  const { tiene } = useAuth()
  const { data } = useParametros()
  const guardar = useGuardarParametros()

  if (!tiene(P.ADMIN_PARAMETROS)) return <Navigate to="/" replace />
  return (
    <EditorNormas titulo="Normas" grupos={GRUPOS} parametros={data} guardando={guardar.isPending} error={guardar.error}
      alGuardar={(cambios, alTerminar) => guardar.mutate(cambios, { onSuccess: alTerminar })} />
  )
}

/** Lista de normas con sus cambios sin guardar. Solo pinta las que vienen en `parametros`. */
export function EditorNormas({ titulo, intro, grupos, parametros, guardando, error, alGuardar }: {
  titulo: string
  intro?: ReactNode
  grupos: GrupoNormas[]
  parametros?: { clave?: string; valor?: string }[]
  guardando: boolean
  error: Error | null
  alGuardar: (cambios: Record<string, string>, alTerminar: () => void) => void
}) {
  const [cambios, setCambios] = useState<Record<string, number>>({})
  const [guardado, setGuardado] = useState(false)
  // El resultado sale arriba del todo y el botón de guardar está abajo
  useEffect(() => {
    if (guardado || error) window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [guardado, error])
  if (!parametros) return <><Cabecera titulo={titulo} volver />{error ? null : <Cargando />}</>

  const original = Object.fromEntries(parametros.map((p) => [p.clave!, Number(p.valor || 0)]))
  const valor = (c: string) => cambios[c] ?? original[c] ?? 0
  const pendientes = Object.entries(cambios).filter(([c, n]) => n !== original[c])

  return (
    <>
      <Cabecera titulo={titulo} volver />
      <main className="mx-auto max-w-lg space-y-6 px-5 pb-40">
        {guardado && !pendientes.length && <Aviso tipo="exito">Normas guardadas.</Aviso>}
        {error && <Aviso>{error.message}</Aviso>}
        {intro}
        {grupos.map((g) => (
          <Seccion key={g.titulo} titulo={g.titulo}>
            <Tarjeta className="divide-y divide-tinta-900/6 overflow-hidden">
              {g.normas.filter((n) => n.clave in original).map((n) => (
                <Contador key={n.clave} norma={n} valor={valor(n.clave)} cambiada={valor(n.clave) !== original[n.clave]}
                  alCambiar={(x) => { setGuardado(false); setCambios((a) => ({ ...a, [n.clave]: x })) }} />
              ))}
            </Tarjeta>
          </Seccion>
        ))}
        {pendientes.length > 0 && (
          <BarraCambios cuantos={pendientes.length} guardando={guardando} alDeshacer={() => setCambios({})}
            alGuardar={() => alGuardar(Object.fromEntries(pendientes.map(([c, n]) => [c, String(n)])),
              () => { setCambios({}); setGuardado(true) })} />
        )}
      </main>
    </>
  )
}

export function BarraCambios({ cuantos, guardando, alDeshacer, alGuardar }: {
  cuantos: number
  guardando: boolean
  alDeshacer: () => void
  alGuardar: () => void
}) {
  return (
    <BarraAccion>
      <Boton variante="secundario" onClick={alDeshacer}>Deshacer</Boton>
      <Boton bloque className="flex-1" cargando={guardando} onClick={alGuardar}>
        Guardar {cuantos === 1 ? '1 cambio' : `${cuantos} cambios`}
      </Boton>
    </BarraAccion>
  )
}

export function Contador({ norma, valor, cambiada, alCambiar }: {
  norma: Norma
  valor: number
  cambiada: boolean
  alCambiar: (n: number) => void
}) {
  const boton = `grid size-11 place-items-center rounded-full bg-papel-200/80 active:bg-papel-200 disabled:opacity-30`
  const lista = norma.valores
  // Con lista se sigue su orden; si el guardado no está en ella, se salta al valor más cercano
  const i = lista?.indexOf(valor) ?? -1
  const menos = !lista ? valor - 1 : i >= 0 ? lista[i - 1] : [...lista].reverse().find((x) => x < valor)
  const mas = !lista ? valor + 1 : i >= 0 ? lista[i + 1] : lista.find((x) => x > valor)
  return (
    <div className="flex items-center gap-3 px-4 py-3.5">
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{norma.titulo}</p>
        <p className="text-[13px] leading-snug text-tinta-500">{norma.ayuda}</p>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <button type="button" className={boton} aria-label={`Menos: ${norma.titulo}`} disabled={menos == null || menos < (norma.minimo ?? 0)}
          onClick={() => menos != null && alCambiar(menos)}>
          <Minus className="size-4" aria-hidden />
        </button>
        {lista ? (
          <span className={`w-[5.5rem] text-center text-[14px] leading-tight font-semibold tabular-nums ${cambiada ? 'text-azafran-700' : ''}`}
            aria-live="polite">
            {norma.mostrar(valor)}
          </span>
        ) : (
          <input inputMode="numeric" aria-label={norma.titulo} value={valor === 0 ? '' : String(valor)} placeholder="∞"
            onChange={(e) => alCambiar(Math.min(norma.maximo, Number(e.target.value.replace(/\D/g, '') || 0)))}
            className={`h-11 w-16 rounded-xl border-0 bg-transparent text-center text-[17px] font-semibold tabular-nums
              placeholder:text-tinta-400 focus:bg-papel-50 focus:ring-2 focus:ring-azafran-500 focus:outline-none
              ${cambiada ? 'text-azafran-700' : ''}`} />
        )}
        <button type="button" className={boton} aria-label={`Más: ${norma.titulo}`} disabled={mas == null || mas > norma.maximo}
          onClick={() => mas != null && alCambiar(mas)}>
          <Plus className="size-4" aria-hidden />
        </button>
      </div>
    </div>
  )
}
