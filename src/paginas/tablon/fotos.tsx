import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ImageOff, ImagePlus, Loader2, Star, X } from 'lucide-react'
import { ErrorApi } from '../../api/cliente'
import { subirAdjunto, useArchivo } from '../../api/adjuntos'

export const MAX_FOTOS = 10

/** Una foto del tablón (se descarga con el token y se guarda en caché). */
export function Foto({ id, className = '', alt = '' }: { id: number; className?: string; alt?: string }) {
  const { data, isError } = useArchivo(id)
  if (isError) {
    return (
      <div className={`grid place-items-center bg-papel-200 text-tinta-400 ${className}`}>
        <ImageOff className="size-6" aria-label="No se ha podido cargar la foto" />
      </div>
    )
  }
  if (!data) return <div className={`animate-pulse bg-papel-200 ${className}`} />
  return <img src={data.url} alt={alt} draggable={false} className={`object-cover ${className}`} />
}

/** Fotos de una noticia al escribirla: añadir varias a la vez, quitar y elegir la portada (la primera). */
export function EditorFotos({ ids, alCambiar }: { ids: number[]; alCambiar: (ids: number[]) => void }) {
  const entrada = useRef<HTMLInputElement>(null)
  const [subiendo, setSubiendo] = useState(0)
  const [error, setError] = useState<string>()
  const libres = MAX_FOTOS - ids.length

  async function anadir(archivos: FileList | null) {
    if (!archivos?.length) return
    setError(undefined)
    const elegidos = [...archivos].slice(0, libres)
    if (archivos.length > libres) setError(`Caben ${MAX_FOTOS} fotos por aviso; se han añadido las ${libres} primeras.`)
    setSubiendo(elegidos.length)
    let actuales = ids
    for (const archivo of elegidos) {
      try {
        const subido = await subirAdjunto(archivo, 'TABLON')
        actuales = [...actuales, subido.id!]
        alCambiar(actuales)
      } catch (e) {
        setError(e instanceof ErrorApi ? e.message : 'No se ha podido subir una de las fotos.')
      } finally {
        setSubiendo((n) => n - 1)
      }
    }
    if (entrada.current) entrada.current.value = ''
  }

  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between">
        <span className="text-[13px] font-semibold text-tinta-700">Fotos</span>
        {ids.length > 1 && <span className="text-[12px] text-tinta-500">Toca la estrella para elegir la portada</span>}
      </div>
      <input ref={entrada} type="file" accept="image/*" multiple className="sr-only" tabIndex={-1}
        onChange={(e) => anadir(e.target.files)} />
      <ul className="grid grid-cols-3 gap-2">
        {ids.map((id, i) => (
          <li key={id} className="relative aspect-square overflow-hidden rounded-2xl">
            <Foto id={id} className="size-full" />
            {i === 0 ? (
              <span className="absolute bottom-1.5 left-1.5 rounded-full bg-azafran-500 px-2 py-0.5 text-[11px] font-bold text-tinta-950">
                Portada
              </span>
            ) : (
              <button type="button" aria-label="Usar de portada"
                onClick={() => alCambiar([id, ...ids.filter((x) => x !== id)])}
                className="absolute bottom-1 left-1 grid size-9 place-items-center color-fijo rounded-full bg-tinta-900/60 text-papel-50 backdrop-blur">
                <Star className="size-4" aria-hidden />
              </button>
            )}
            <button type="button" aria-label="Quitar la foto" onClick={() => alCambiar(ids.filter((x) => x !== id))}
              className="absolute top-1 right-1 grid size-9 place-items-center color-fijo rounded-full bg-tinta-900/60 text-papel-50 backdrop-blur">
              <X className="size-4" aria-hidden />
            </button>
          </li>
        ))}
        {Array.from({ length: subiendo }, (_, i) => (
          <li key={`s${i}`} className="grid aspect-square place-items-center rounded-2xl bg-papel-200">
            <Loader2 className="size-6 animate-spin text-tinta-400" aria-label="Subiendo" />
          </li>
        ))}
        {libres - subiendo > 0 && (
          <li>
            <button type="button" onClick={() => entrada.current?.click()}
              className="flex aspect-square w-full flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed
                border-tinta-900/15 bg-papel-50 text-[13px] font-semibold text-tinta-600 active:bg-papel-200">
              <ImagePlus className="size-6" aria-hidden />
              {ids.length ? 'Añadir' : 'Añadir fotos'}
            </button>
          </li>
        )}
      </ul>
      {error && <p className="mt-1.5 text-[13px] text-alhena-600">{error}</p>}
    </div>
  )
}

/** Las fotos de una noticia bajo el texto; al tocarlas se abren a pantalla completa. */
export function Galeria({ ids, desde = 0 }: { ids: number[]; desde?: number }) {
  const [abierta, setAbierta] = useState<number>()
  const resto = ids.slice(desde)
  if (!resto.length) return null
  return (
    <>
      <ul className={`grid gap-2 ${resto.length === 1 ? 'grid-cols-1' : 'grid-cols-2'}`}>
        {resto.map((id, i) => (
          <li key={id} className={resto.length % 2 === 1 && i === 0 && resto.length > 1 ? 'col-span-2' : ''}>
            <button type="button" onClick={() => setAbierta(desde + i)} aria-label={`Ver la foto ${desde + i + 1}`}
              className="block w-full overflow-hidden rounded-2xl active:opacity-90">
              <Foto id={id} className={`w-full ${resto.length === 1 || (resto.length % 2 === 1 && i === 0) ? 'aspect-[4/3]' : 'aspect-square'}`} />
            </button>
          </li>
        ))}
      </ul>
      {abierta !== undefined && <Visor ids={ids} inicio={abierta} alCerrar={() => setAbierta(undefined)} />}
    </>
  )
}

/** Portada de la noticia, que también abre el visor. */
export function Portada({ ids, className = '' }: { ids: number[]; className?: string }) {
  const [abierta, setAbierta] = useState(false)
  if (!ids.length) return null
  return (
    <>
      <button type="button" onClick={() => setAbierta(true)} aria-label="Ver la foto" className={`block w-full ${className}`}>
        <Foto id={ids[0]} className="aspect-[4/3] w-full" />
      </button>
      {abierta && <Visor ids={ids} inicio={0} alCerrar={() => setAbierta(false)} />}
    </>
  )
}

/** Visor a pantalla completa: se pasa de foto deslizando, se cierra con la X, «Atrás» del sistema o Escape. */
function Visor({ ids, inicio, alCerrar }: { ids: number[]; inicio: number; alCerrar: () => void }) {
  const carril = useRef<HTMLDivElement>(null)
  const [actual, setActual] = useState(inicio)
  const cerrar = useRef(alCerrar)
  cerrar.current = alCerrar

  useEffect(() => {
    const c = carril.current
    if (c) c.scrollLeft = inicio * c.clientWidth
    // El visor ocupa una entrada del historial: el «atrás» del móvil lo cierra en vez de salir de la noticia.
    // Cerrar con la X o Escape también va hacia atrás, y es el popstate el que lo cierra.
    if (!history.state?.visor) history.pushState({ ...history.state, visor: true }, '')
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && history.back()
    const atras = () => cerrar.current()
    window.addEventListener('keydown', tecla)
    window.addEventListener('popstate', atras)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', tecla)
      window.removeEventListener('popstate', atras)
      document.body.style.overflow = ''
    }
  }, [inicio])

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Fotos" className="fixed inset-0 z-50 color-fijo bg-tinta-950 animate-entrar">
      <div ref={carril} onScroll={(e) => setActual(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="flex h-full snap-x snap-mandatory overflow-x-auto overscroll-contain [scrollbar-width:none]">
        {ids.map((id) => (
          <div key={id} className="grid h-full w-full shrink-0 snap-center place-items-center">
            <Foto id={id} className="max-h-full w-full !object-contain" />
          </div>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between p-4 pt-[max(1rem,env(safe-area-inset-top))]">
        <span className="color-fijo rounded-full bg-tinta-900/70 px-3 py-1 text-[14px] font-semibold text-papel-100 tabular-nums">
          {ids.length > 1 ? `${actual + 1} / ${ids.length}` : ''}
        </span>
        <button type="button" onClick={() => history.back()} aria-label="Cerrar"
          className="pointer-events-auto grid size-11 place-items-center color-fijo rounded-full bg-tinta-900/70 text-papel-50">
          <X className="size-5" aria-hidden />
        </button>
      </div>
    </div>,
    document.body,
  )
}
