import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { EyeOff, Pencil, Pin, Send, Trash2 } from 'lucide-react'
import { ErrorApi } from '../../api/cliente'
import { useAuth } from '../../auth/AuthProvider'
import { P } from '../../auth/permisos'
import { Cabecera } from '../../componentes/Cabecera'
import { Ornamento } from '../../componentes/marca'
import { Aviso, Boton, Cargando } from '../../componentes/ui'
import { fechaLarga, aDia, deFechaHora, horaDe } from '../../lib/fechas'
import { useBorrarNoticia, useNoticia, usePublicar } from './api'
import { EditorNoticia } from './EditorNoticia'
import { Galeria, Portada } from './fotos'

export function NoticiaDetalle() {
  const id = Number(useParams().id)
  const navigate = useNavigate()
  const { tiene } = useAuth()
  const { data: n, isLoading, isError } = useNoticia(id)
  const publicar = usePublicar()
  const borrar = useBorrarNoticia()
  const [editando, setEditando] = useState(false)
  const [confirmar, setConfirmar] = useState(false)

  if (isLoading) return <Cargando />
  if (isError || !n) return <Navigate to="/tablon" replace />
  if (editando) return <EditorNoticia noticia={n} alTerminar={() => setEditando(false)} />

  const puedeEditar = tiene(P.NOTICIAS_EDITAR)
  const cuando = n.fechaPublicacion ?? n.fechaActualizacion!
  const error = publicar.error ?? borrar.error

  return (
    <>
      <Cabecera titulo={n.publicada ? 'Tablón' : 'Borrador'} volver />
      <main className="mx-auto max-w-lg px-5 pb-10">
        <article className="overflow-hidden rounded-3xl bg-papel-50 shadow-tarjeta">
          <Portada ids={n.imagenes ?? []} />
          <div className="p-6">
          {n.fijada && (
            <span className="mb-3 inline-flex items-center gap-1 rounded-full bg-azafran-200 px-2.5 py-0.5 text-[12px] font-bold text-azafran-800">
              <Pin className="size-3.5" aria-hidden /> Fijado
            </span>
          )}
          <h2 className="text-[28px] leading-[1.15] font-semibold text-balance">{n.titulo}</h2>
          {n.subtitulo && <p className="mt-2 text-[17px] font-semibold text-tinta-600">{n.subtitulo}</p>}
          <p className="mt-3 text-[13px] text-tinta-500">
            {n.autorNombre ?? 'La junta'} · {fechaLarga(aDia(deFechaHora(cuando)))}, {horaDe(cuando)}
          </p>
          <Ornamento className="my-5 text-azafran-500" />
          <div className="text-[17px] leading-relaxed whitespace-pre-line text-tinta-800">{n.contenido}</div>
          {(n.imagenes?.length ?? 0) > 1 && <div className="mt-6"><Galeria ids={n.imagenes!} desde={1} /></div>}
          {n.pie && <p className="mt-6 border-t border-tinta-900/8 pt-4 text-[15px] text-tinta-500 italic">{n.pie}</p>}
          </div>
        </article>

        {(puedeEditar || tiene(P.NOTICIAS_ELIMINAR)) && (
          <div className="mt-5 space-y-3">
            {error && <Aviso>{error instanceof ErrorApi ? error.message : 'Algo ha ido mal.'}</Aviso>}
            {puedeEditar && (
              <div className="grid grid-cols-2 gap-3">
                <Boton variante="secundario" icono={<Pencil className="size-4" aria-hidden />} onClick={() => setEditando(true)}>
                  Editar
                </Boton>
                <Boton
                  variante={n.publicada ? 'secundario' : 'primario'}
                  cargando={publicar.isPending}
                  icono={n.publicada ? <EyeOff className="size-4" aria-hidden /> : <Send className="size-4" aria-hidden />}
                  onClick={() => publicar.mutate({ id, publicar: !n.publicada })}
                >
                  {n.publicada ? 'Retirar' : 'Publicar'}
                </Boton>
              </div>
            )}
            {tiene(P.NOTICIAS_ELIMINAR) && (confirmar ? (
              <div className="space-y-3 rounded-2xl bg-alhena-50 p-4">
                <p className="text-[15px] text-alhena-600">Se borrará para siempre. Si solo quieres quitarla del tablón, usa «Retirar».</p>
                <div className="grid grid-cols-2 gap-3">
                  <Boton variante="secundario" onClick={() => setConfirmar(false)}>Mantener</Boton>
                  <Boton variante="peligro" cargando={borrar.isPending}
                    onClick={() => borrar.mutate(id, { onSuccess: () => navigate('/tablon', { replace: true }) })}>
                    Borrar
                  </Boton>
                </div>
              </div>
            ) : (
              <Boton variante="fantasma" bloque className="!text-alhena-600" icono={<Trash2 className="size-4" aria-hidden />}
                onClick={() => setConfirmar(true)}>
                Borrar
              </Boton>
            ))}
          </div>
        )}
      </main>
    </>
  )
}
