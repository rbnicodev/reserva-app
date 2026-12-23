import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { Pin } from 'lucide-react'
import { ErrorApi } from '../../api/cliente'
import { useAuth } from '../../auth/AuthProvider'
import { P } from '../../auth/permisos'
import { Cabecera } from '../../componentes/Cabecera'
import { Aviso, Boton, Campo } from '../../componentes/ui'
import { useGuardarNoticia, type Noticia } from './api'
import { EditorFotos } from './fotos'

/** Página para escribir un aviso nuevo (ruta /tablon/nueva). */
export function NuevaNoticia() {
  const { tiene } = useAuth()
  const navigate = useNavigate()
  if (!tiene(P.NOTICIAS_CREAR)) return <Navigate to="/tablon" replace />
  return <EditorNoticia alTerminar={(id) => navigate(id ? `/tablon/${id}` : '/tablon', { replace: true })} />
}

/** Escribir o editar: título, subtítulo, texto, fotos, pie y fijar. Al crear se puede publicar o dejar en borrador. */
export function EditorNoticia({ noticia, alTerminar }: { noticia?: Noticia; alTerminar: (id?: number) => void }) {
  const [titulo, setTitulo] = useState(noticia?.titulo ?? '')
  const [subtitulo, setSubtitulo] = useState(noticia?.subtitulo ?? '')
  const [contenido, setContenido] = useState(noticia?.contenido ?? '')
  const [pie, setPie] = useState(noticia?.pie ?? '')
  const [fijada, setFijada] = useState(noticia?.fijada ?? false)
  const [imagenes, setImagenes] = useState<number[]>(noticia?.imagenes ?? [])
  const guardar = useGuardarNoticia()
  const valido = titulo.trim() && contenido.trim()

  function enviar(publicar: boolean) {
    guardar.mutate(
      { id: noticia?.id, titulo, subtitulo, contenido, pie, fijada, publicar, imagenes },
      { onSuccess: (n) => alTerminar(n?.id) },
    )
  }

  return (
    <>
      <Cabecera titulo={noticia ? 'Editar' : 'Nuevo aviso'} volver />
      <main className="mx-auto max-w-lg space-y-4 px-5 pb-40">
        {guardar.error && <Aviso>{guardar.error instanceof ErrorApi ? guardar.error.message : 'No se ha podido guardar.'}</Aviso>}
        <Campo etiqueta="Título" name="titulo" value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={255}
          placeholder="Limpieza general el sábado" />
        <Campo etiqueta="Subtítulo (opcional)" name="subtitulo" value={subtitulo} onChange={(e) => setSubtitulo(e.target.value)} maxLength={255} />
        <div>
          <label htmlFor="contenido" className="mb-1.5 block text-[13px] font-semibold text-tinta-700">Texto</label>
          <textarea
            id="contenido"
            value={contenido}
            onChange={(e) => setContenido(e.target.value)}
            rows={9}
            placeholder="Cuenta lo que tengan que saber…"
            className="block w-full resize-y rounded-2xl border-0 bg-papel-50 px-4 py-3 leading-relaxed ring-1 ring-tinta-900/12 ring-inset
              placeholder:text-tinta-400 focus:ring-2 focus:ring-azafran-500 focus:outline-none"
          />
        </div>
        <EditorFotos ids={imagenes} alCambiar={setImagenes} />
        <Campo etiqueta="Pie (opcional)" name="pie" value={pie} onChange={(e) => setPie(e.target.value)} placeholder="La junta" />

        <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl bg-papel-50 px-4 ring-1 ring-tinta-900/8">
          <Pin className="size-5 text-azafran-700" aria-hidden />
          <span className="flex-1">
            <span className="block font-semibold">Fijar arriba</span>
            <span className="block text-[13px] text-tinta-500">Se queda el primero hasta que lo desfijes</span>
          </span>
          <input type="checkbox" checked={fijada} onChange={(e) => setFijada(e.target.checked)}
            className="size-6 accent-tinta-900" />
        </label>
      </main>

      <div className="barra-accion fixed inset-x-0 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-30 border-t border-tinta-900/8 bg-papel-50/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-lg gap-3 px-5 py-3">
          {noticia ? (
            <>
              <Boton variante="secundario" className="flex-1" onClick={() => alTerminar(noticia.id)}>Cancelar</Boton>
              <Boton className="flex-1" disabled={!valido} cargando={guardar.isPending} onClick={() => enviar(false)}>Guardar</Boton>
            </>
          ) : (
            <>
              <Boton variante="secundario" className="flex-1" disabled={!valido} cargando={guardar.isPending && !guardar.variables?.publicar}
                onClick={() => enviar(false)}>
                Borrador
              </Boton>
              <Boton className="flex-1" disabled={!valido} cargando={guardar.isPending && !!guardar.variables?.publicar}
                onClick={() => enviar(true)}>
                Publicar
              </Boton>
            </>
          )}
        </div>
      </div>
    </>
  )
}
