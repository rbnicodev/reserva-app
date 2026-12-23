import { useEffect, useState } from 'react'
import { Cabecera } from '../../componentes/Cabecera'
import { Aviso, Campo, Tarjeta } from '../../componentes/ui'
import { BarraCambios, Contador } from '../ajustes/Normas'
import { AreaTexto, Seccion } from '../pagos/comun'
import { useAjustes, useGuardarAjustes, type Ajuste } from './api'
import { plural, SinDatos } from './comun'

const AVISO = 'aljawas.plataforma.aviso'
const MB = 1024 * 1024
const minutos = (n: number) => (n >= 60 && n % 60 === 0 ? `${n / 60} h` : `${n} min`)
const PLAZOS_MIN = [1, 5, 10, 15, 20, 30, 45, 60, 120, 240, 480, 720, 1440]

type Texto = { titulo: string; ayuda: string; valores?: number[]; mostrar?: (n: number) => string }

/** Textos de los ajustes conocidos. Uno nuevo del backend sale igualmente, con su descripción. */
const TEXTOS: Record<string, Texto> = {
  'aljawas.auth.max-intentos-fallidos': {
    titulo: 'Contraseñas mal seguidas', ayuda: 'Las que se permiten antes de bloquear la cuenta un rato.',
    valores: Array.from({ length: 18 }, (_, i) => i + 3), mostrar: String,
  },
  'aljawas.auth.minutos-bloqueo': {
    titulo: 'Duración del bloqueo', ayuda: 'Tiempo hasta poder volver a probar.', valores: PLAZOS_MIN, mostrar: minutos,
  },
  'aljawas.sesion.dias-inactividad': {
    titulo: 'Sesión sin usar', ayuda: 'Tiempo sin abrir la app hasta tener que entrar otra vez.',
    valores: [1, 2, 3, 5, 7, 10, 14, 21, 30, 45, 60, 90], mostrar: (n) => plural(n, 'día', 'días'),
  },
  'aljawas.auth.limite.por-ip': {
    titulo: 'Intentos por conexión', ayuda: 'Entradas desde una misma wifi. Súbelo si muchos socios entran a la vez en el local.',
    valores: [10, 20, 30, 50, 75, 100, 150, 200, 300, 500, 1000, 2000, 5000, 10000], mostrar: (n) => n.toLocaleString('es-ES'),
  },
  'aljawas.auth.limite.por-email': {
    titulo: 'Intentos por email', ayuda: 'Entradas con un mismo email.',
    valores: [3, 5, 10, 15, 20, 30, 50, 100, 200, 500, 1000], mostrar: (n) => n.toLocaleString('es-ES'),
  },
  'aljawas.auth.limite.ventana-minutos': {
    titulo: 'Se cuentan durante', ayuda: 'Tiempo en el que se suman los intentos por conexión y por email.',
    valores: PLAZOS_MIN, mostrar: minutos,
  },
  'aljawas.avisos.activos': {
    titulo: 'Avisos automáticos', ayuda: 'Emails de deudas y de limpieza en todos los locales. Los que tocaran con esto apagado pueden no enviarse después.',
  },
  'aljawas.avisos.hora': {
    titulo: 'Hora de envío', ayuda: 'En hora peninsular.', valores: Array.from({ length: 24 }, (_, i) => i),
    mostrar: (n) => `${String(n).padStart(2, '0')}:00`,
  },
  'aljawas.adjuntos.max-bytes': {
    titulo: 'Tamaño de cada archivo', ayuda: 'Máximo de cada foto o PDF.', valores: Array.from({ length: 11 }, (_, i) => (i + 1) * MB),
    mostrar: (n) => `${(n / MB).toLocaleString('es-ES', { maximumFractionDigits: 1 })} MB`,
  },
  'aljawas.tablon.max-imagenes': {
    titulo: 'Fotos por publicación', ayuda: 'Máximo en cada noticia del tablón.', valores: Array.from({ length: 20 }, (_, i) => i + 1),
    mostrar: String,
  },
}

/** Nombre corto de un ajuste, para el registro de cambios. */
export const tituloAjuste = (clave: string) => (clave === AVISO ? 'Mensaje para todos' : TEXTOS[clave]?.titulo)

/** Configuración de toda la plataforma: vale al momento para todos los locales. */
export function AjustesPlataforma() {
  const consulta = useAjustes()
  const guardar = useGuardarAjustes()
  const [cambios, setCambios] = useState<Record<string, string>>({})
  const [guardado, setGuardado] = useState(false)
  // El resultado sale arriba del todo y el botón de guardar está abajo
  useEffect(() => {
    if (guardado || guardar.error) window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [guardado, guardar.error])
  const ajustes = consulta.data
  if (!ajustes) return <><Cabecera titulo="Ajustes" /><SinDatos consulta={consulta} /></>

  const valor = (a: Ajuste) => cambios[a.clave!] ?? a.valor ?? ''
  const cambiar = (a: Ajuste, v: string) => { setGuardado(false); setCambios((c) => ({ ...c, [a.clave!]: v })) }
  const pendientes = ajustes.filter((a) => valor(a).trim() !== (a.valor ?? ''))
  const aviso = ajustes.find((a) => a.clave === AVISO)
  const secciones = [...new Set(ajustes.filter((a) => a !== aviso).map((a) => a.seccion ?? ''))]

  return (
    <>
      <Cabecera titulo="Ajustes" />
      <main className="mx-auto max-w-lg space-y-6 px-5 pb-40">
        {guardado && !pendientes.length && <Aviso tipo="exito">Ajustes guardados. Ya valen para todos.</Aviso>}
        {guardar.error && <Aviso>{guardar.error.message}</Aviso>}
        {aviso && (
          <Seccion titulo="Mensaje para todos">
            <AreaTexto etiqueta="Sale arriba en la app y al entrar" valor={valor(aviso)}
              placeholder="El domingo de 9 a 10 la app no funcionará por mantenimiento."
              alCambiar={(x) => cambiar(aviso, x.slice(0, aviso.maximo ?? 500))} />
            <p className="mt-1.5 px-1 text-[13px] text-tinta-500">
              Vacío: no se muestra. {valor(aviso).length > 400 && `${valor(aviso).length} de ${aviso.maximo} letras.`}
            </p>
          </Seccion>
        )}
        {secciones.map((s) => (
          <Seccion key={s} titulo={s}>
            <Tarjeta className="divide-y divide-tinta-900/6 overflow-hidden">
              {ajustes.filter((a) => a !== aviso && (a.seccion ?? '') === s).map((a) => (
                <Control key={a.clave} ajuste={a} valor={valor(a)} alCambiar={(v) => cambiar(a, v)} />
              ))}
            </Tarjeta>
          </Seccion>
        ))}
        {pendientes.length > 0 && (
          <BarraCambios cuantos={pendientes.length} guardando={guardar.isPending} alDeshacer={() => setCambios({})}
            alGuardar={() => guardar.mutate(pendientes.map((ajuste) => ({ ajuste, valor: valor(ajuste).trim() })), {
              onSuccess: () => { setCambios({}); setGuardado(true) },
            })} />
        )}
      </main>
    </>
  )
}

function Control({ ajuste, valor, alCambiar }: { ajuste: Ajuste; valor: string; alCambiar: (v: string) => void }) {
  const t: Texto = TEXTOS[ajuste.clave!] ?? { titulo: ajuste.descripcion ?? ajuste.clave!, ayuda: '' }
  const tipo = ajuste.tipo?.toLowerCase()
  if (tipo === 'boolean') {
    const activo = valor === 'true'
    return (
      <button type="button" role="switch" aria-checked={activo} onClick={() => alCambiar(String(!activo))}
        className="flex w-full items-center gap-3 px-4 py-3.5 text-left active:bg-tinta-900/4">
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">{t.titulo}</span>
          <span className="block text-[13px] leading-snug text-tinta-500">{t.ayuda}</span>
        </span>
        <span aria-hidden className={`h-8 w-13 shrink-0 rounded-full p-1 transition-colors ${activo ? 'bg-oliva-600' : 'bg-tinta-300'}`}>
          <span className={`color-fijo block size-6 rounded-full bg-papel-50 shadow-sm transition-transform ${activo ? 'translate-x-5' : ''}`} />
        </span>
      </button>
    )
  }
  if (tipo !== 'integer' || !t.valores) {
    return (
      <Campo className="px-4 py-3.5" etiqueta={t.titulo} name={ajuste.clave} value={valor} autoComplete="off"
        inputMode={tipo === 'integer' ? 'numeric' : undefined}
        ayuda={tipo === 'integer' ? `Entre ${ajuste.minimo} y ${ajuste.maximo}` : undefined} onChange={(e) => alCambiar(e.target.value)} />
    )
  }
  const minimo = ajuste.minimo ?? 0
  const maximo = ajuste.maximo ?? Number.MAX_SAFE_INTEGER
  const mostrar = t.mostrar ?? String
  const deFabrica = ajuste.valorDeFabrica
  return (
    <Contador valor={Number(valor)} cambiada={valor !== ajuste.valor} alCambiar={(n) => alCambiar(String(n))}
      norma={{
        clave: ajuste.clave!, titulo: t.titulo, minimo, maximo, mostrar,
        ayuda: t.ayuda + (deFabrica && valor !== deFabrica ? ` Lo normal: ${mostrar(Number(deFabrica))}.` : ''),
        valores: t.valores.filter((n) => n >= minimo && n <= maximo),
      }} />
  )
}
