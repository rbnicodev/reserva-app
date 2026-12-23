import { useState, type ReactNode } from 'react'
import { Navigate } from 'react-router'
import { Download, FileSpreadsheet, FileText, Share2 } from 'lucide-react'
import { useAuth } from '../../auth/AuthProvider'
import { P } from '../../auth/permisos'
import { Cabecera } from '../../componentes/Cabecera'
import { Aviso, Boton, Campo, Tarjeta } from '../../componentes/ui'
import { aDia, deDia, finDeMes, hoy, inicioDeMes, type Dia } from '../../lib/fechas'
import { exportarContabilidad, type FormatoExportacion } from './api'
import { Seccion } from './comun'

type Periodo = 'anio' | 'anioPasado' | 'trimestre' | 'trimestrePasado' | 'mes' | 'mesPasado' | 'otras'

const fmtDia = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' })
const fmtDiaAnio = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })
const corto = (dia: Dia) => fmtDia.format(deDia(dia)).replace('.', '')
const largo = (dia: Dia) => fmtDiaAnio.format(deDia(dia)).replace('.', '')

function inicioTrimestre(dia: Dia, n = 0): Dia {
  const f = deDia(dia)
  return aDia(new Date(f.getFullYear(), Math.floor(f.getMonth() / 3) * 3 + n * 3, 1))
}

/** Rango de cada periodo rápido, contado desde hoy. */
function rango(periodo: Exclude<Periodo, 'otras'>): [Dia, Dia] {
  const h = hoy()
  const anio = deDia(h).getFullYear()
  switch (periodo) {
    case 'anio': return [`${anio}-01-01`, `${anio}-12-31`]
    case 'anioPasado': return [`${anio - 1}-01-01`, `${anio - 1}-12-31`]
    case 'trimestre': return [inicioTrimestre(h), finDeMes(inicioDeMes(inicioTrimestre(h), 2))]
    case 'trimestrePasado': return [inicioTrimestre(h, -1), finDeMes(inicioDeMes(inicioTrimestre(h, -1), 2))]
    case 'mes': return [inicioDeMes(h), finDeMes(h)]
    case 'mesPasado': return [inicioDeMes(h, -1), finDeMes(inicioDeMes(h, -1))]
  }
}

function describir(desde: Dia, hasta: Dia): string {
  const [ad, md, dd] = desde.split('-')
  const [ah, mh] = hasta.split('-')
  if (md === '01' && dd === '01' && hasta === `${ad}-12-31`) return `Año ${ad}`
  if (ad === ah && dd === '01' && hasta === finDeMes(desde) && md === mh) {
    return new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' }).format(deDia(desde))
  }
  return ad === ah ? `${corto(desde)} – ${largo(hasta)}` : `${largo(desde)} – ${largo(hasta)}`
}

const PERIODOS: { id: Periodo; titulo: string }[] = [
  { id: 'anio', titulo: 'Este año' },
  { id: 'anioPasado', titulo: 'Año pasado' },
  { id: 'trimestre', titulo: 'Este trimestre' },
  { id: 'trimestrePasado', titulo: 'Trimestre pasado' },
  { id: 'mes', titulo: 'Este mes' },
  { id: 'mesPasado', titulo: 'Mes pasado' },
]

/** Contabilidad de un periodo en Excel o PDF para la gestoría, el registro o la asamblea. */
export function Exportar() {
  const { tiene } = useAuth()
  const [periodo, setPeriodo] = useState<Periodo>('anio')
  const [desdeLibre, setDesdeLibre] = useState(rango('anio')[0])
  const [hastaLibre, setHastaLibre] = useState(hoy())
  const [ocupado, setOcupado] = useState<string>()
  const [error, setError] = useState<string>()
  const [hecho, setHecho] = useState<string>()

  if (!tiene(P.PAGOS_LISTAR)) return <Navigate to="/pagos" replace />

  const [desde, hasta] = periodo === 'otras' ? [desdeLibre, hastaLibre] : rango(periodo)
  const rangoValido = Boolean(desde && hasta && desde <= hasta)
  const puedeCompartir = typeof navigator.canShare === 'function'
    && navigator.canShare({ files: [new File([''], 'x.pdf', { type: 'application/pdf' })] })

  async function obtener(formato: FormatoExportacion, accion: 'descargar' | 'compartir') {
    setError(undefined)
    setHecho(undefined)
    setOcupado(`${formato}-${accion}`)
    try {
      const archivo = await exportarContabilidad(formato, desde, hasta)
      if (accion === 'compartir') {
        try {
          await navigator.share({ files: [archivo], title: `Contabilidad · ${describir(desde, hasta)}` })
          return
        } catch (e) {
          if (e instanceof DOMException && e.name === 'AbortError') return
          // El navegador no deja compartir tras la espera: se descarga sin más
        }
      }
      const url = URL.createObjectURL(archivo)
      const a = document.createElement('a')
      a.href = url
      a.download = archivo.name
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
      setHecho(`Descargado ${archivo.name}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se ha podido generar el archivo.')
    } finally {
      setOcupado(undefined)
    }
  }

  return (
    <>
      <Cabecera titulo="Exportar contabilidad" volver />
      <main className="mx-auto max-w-lg space-y-6 px-5 pb-10">
        <p className="px-1 text-[15px] text-tinta-600">
          Para la gestoría, el registro de asociaciones o la asamblea: el resultado, el dinero de cada cuenta,
          el libro diario y la situación al cierre (lo que deben los socios, lo que se les debe y lo pendiente de pago).
        </p>

        <Seccion titulo="Periodo">
          <div className="grid grid-cols-2 gap-2">
            {PERIODOS.map((p) => {
              const [d, h] = rango(p.id as Exclude<Periodo, 'otras'>)
              const activo = periodo === p.id
              return (
                <button key={p.id} type="button" onClick={() => setPeriodo(p.id)} aria-pressed={activo}
                  className={`min-h-16 rounded-2xl px-3.5 py-2.5 text-left transition-colors ${activo
                    ? 'color-fijo bg-tinta-900 text-papel-50 shadow-tarjeta'
                    : 'bg-papel-50 text-tinta-900 ring-1 ring-inset ring-tinta-900/10 active:bg-papel-200'}`}>
                  <span className="block text-[15px] font-semibold">{p.titulo}</span>
                  <span className={`block text-[12.5px] first-letter:uppercase ${activo ? 'text-azafran-300' : 'text-tinta-500'}`}>
                    {describir(d, h)}
                  </span>
                </button>
              )
            })}
            <button type="button" onClick={() => setPeriodo('otras')} aria-pressed={periodo === 'otras'}
              className={`col-span-2 min-h-12 rounded-2xl px-3.5 text-left text-[15px] font-semibold ${periodo === 'otras'
                ? 'bg-tinta-900 text-papel-50'
                : 'bg-papel-50 text-tinta-900 ring-1 ring-inset ring-tinta-900/10 active:bg-papel-200'}`}>
              Elegir fechas
            </button>
          </div>
          {periodo === 'otras' && (
            <Tarjeta className="mt-3 grid grid-cols-2 gap-3 p-4">
              <Campo etiqueta="Desde" name="desde" type="date" value={desdeLibre} max={hastaLibre || undefined}
                onChange={(e) => setDesdeLibre(e.target.value)} />
              <Campo etiqueta="Hasta" name="hasta" type="date" value={hastaLibre} min={desdeLibre || undefined}
                onChange={(e) => setHastaLibre(e.target.value)}
                error={desdeLibre && hastaLibre && desdeLibre > hastaLibre ? 'Antes de «desde»' : undefined} />
            </Tarjeta>
          )}
        </Seccion>

        <Seccion titulo="Archivo">
          <div className="space-y-3">
            <Formato
              icono={<FileSpreadsheet className="size-6" aria-hidden />}
              tono="bg-oliva-50 text-oliva-600"
              titulo="Excel"
              detalle="Resumen con balance, libro diario con filtros, socios y pendientes de pago. Lo que suele pedir la gestoría."
              ocupado={ocupado} formato="xlsx" deshabilitado={!rangoValido || Boolean(ocupado)}
              puedeCompartir={puedeCompartir} alPulsar={obtener}
            />
            <Formato
              icono={<FileText className="size-6" aria-hidden />}
              tono="bg-alhena-50 text-alhena-600"
              titulo="PDF"
              detalle="Para imprimir, firmar o presentar en la asamblea."
              ocupado={ocupado} formato="pdf" deshabilitado={!rangoValido || Boolean(ocupado)}
              puedeCompartir={puedeCompartir} alPulsar={obtener}
            />
          </div>
        </Seccion>

        {error && <Aviso>{error}</Aviso>}
        {hecho && <Aviso tipo="exito">{hecho}</Aviso>}

        <p className="px-1 text-[13px] text-tinta-500">
          {rangoValido ? <>Se incluirá <strong className="font-semibold text-tinta-700">{describir(desde, hasta)}</strong>. </> : null}
          Solo cuenta lo confirmado: los gastos de socios por revisar y los apuntes anulados no salen. Los gastos fijos
          cuentan en el mes que tocaban, aunque se pagaran después.
        </p>
      </main>
    </>
  )
}

function Formato({ icono, tono, titulo, detalle, formato, ocupado, deshabilitado, puedeCompartir, alPulsar }: {
  icono: ReactNode
  tono: string
  titulo: string
  detalle: string
  formato: FormatoExportacion
  ocupado?: string
  deshabilitado: boolean
  puedeCompartir: boolean
  alPulsar: (formato: FormatoExportacion, accion: 'descargar' | 'compartir') => void
}) {
  return (
    <Tarjeta className="p-4">
      <div className="flex gap-3.5">
        <span className={`grid size-12 shrink-0 place-items-center rounded-2xl ${tono}`}>{icono}</span>
        <div className="min-w-0">
          <p className="text-[17px] font-semibold">{titulo}</p>
          <p className="text-[13.5px] leading-snug text-tinta-500">{detalle}</p>
        </div>
      </div>
      <div className="mt-4 flex gap-2">
        <Boton bloque className="flex-1" icono={<Download className="size-5" aria-hidden />} disabled={deshabilitado}
          cargando={ocupado === `${formato}-descargar`} onClick={() => alPulsar(formato, 'descargar')}>
          Descargar
        </Boton>
        {puedeCompartir && (
          <Boton variante="secundario" icono={<Share2 className="size-5" aria-hidden />} disabled={deshabilitado}
            cargando={ocupado === `${formato}-compartir`} onClick={() => alPulsar(formato, 'compartir')}>
            Compartir
          </Boton>
        )}
      </div>
    </Tarjeta>
  )
}
