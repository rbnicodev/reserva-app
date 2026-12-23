import { Link, Navigate } from 'react-router'
import { FilePen, Images, Megaphone, PenLine, Pin } from 'lucide-react'
import { useAuth } from '../../auth/AuthProvider'
import { P } from '../../auth/permisos'
import { Cabecera } from '../../componentes/Cabecera'
import { Aviso, Boton, Cargando, Tarjeta } from '../../componentes/ui'
import { haceCuanto } from '../../lib/fechas'
import { useBorradores, useTablon, type Noticia } from './api'
import { Foto } from './fotos'

export function Tablon() {
  const { tiene } = useAuth()
  const redactor = tiene(P.NOTICIAS_CREAR, P.NOTICIAS_EDITAR)
  const { data, isLoading, isError, refetch, hasNextPage, fetchNextPage, isFetchingNextPage } = useTablon()
  const { data: borradores } = useBorradores(redactor)

  if (!tiene(P.NOTICIAS_LISTAR)) return <Navigate to="/" replace />

  return (
    <>
      <Cabecera
        titulo="Tablón"
        accion={tiene(P.NOTICIAS_CREAR) && (
          <Link to="/tablon/nueva" className="-mr-1 flex min-h-11 items-center gap-1.5 rounded-full bg-tinta-900 px-4 text-[14px] font-semibold text-papel-50 active:bg-tinta-800">
            <PenLine className="size-4" aria-hidden /> Escribir
          </Link>
        )}
      />
      <main className="mx-auto max-w-lg space-y-6 px-5 pb-8">
        {redactor && !!borradores?.length && (
          <section>
            <h2 className="mb-2 px-1 font-sans text-[12px] font-bold tracking-[0.14em] text-tinta-500 uppercase">Borradores</h2>
            <Tarjeta className="divide-y divide-tinta-900/6 overflow-hidden">
              {borradores.map((n) => (
                <Link key={n.id} to={`/tablon/${n.id}`} className="flex min-h-14 items-center gap-3 px-5 py-3 active:bg-tinta-900/4">
                  <FilePen className="size-5 shrink-0 text-tinta-400" aria-hidden />
                  <span className="min-w-0 flex-1 truncate font-semibold">{n.titulo}</span>
                  <span className="shrink-0 text-[13px] text-tinta-500">{haceCuanto(n.fechaActualizacion!)}</span>
                </Link>
              ))}
            </Tarjeta>
          </section>
        )}

        {isLoading ? (
          <Cargando />
        ) : isError ? (
          <Aviso>
            No se ha podido cargar el tablón.{' '}
            <button type="button" className="font-semibold underline" onClick={() => refetch()}>Reintentar</button>
          </Aviso>
        ) : !data?.length ? (
          <Tarjeta className="p-6 text-center">
            <Megaphone className="mx-auto size-8 text-tinta-300" aria-hidden />
            <p className="mt-3 font-semibold">El tablón está vacío</p>
            <p className="mt-1 text-[15px] text-tinta-500">Aquí aparecerán los avisos y noticias del local.</p>
          </Tarjeta>
        ) : (
          <ul className="space-y-3">
            {data.map((n, i) => (
              <li key={n.id} className="animate-entrar" style={{ animationDelay: `${Math.min(i, 8) * 30}ms` }}>
                <TarjetaNoticia noticia={n} />
              </li>
            ))}
          </ul>
        )}

        {hasNextPage && (
          <Boton variante="secundario" bloque cargando={isFetchingNextPage} onClick={() => fetchNextPage()}>
            Ver anteriores
          </Boton>
        )}
      </main>
    </>
  )
}

export function TarjetaNoticia({ noticia: n, compacta }: { noticia: Noticia; compacta?: boolean }) {
  const fijada = n.fijada
  const fotos = n.imagenes ?? []
  return (
    <Link
      to={`/tablon/${n.id}`}
      className={`relative block overflow-hidden rounded-3xl shadow-tarjeta transition-transform active:scale-[0.99]
        ${fijada ? 'bg-azafran-100 ring-1 ring-azafran-400/40' : 'bg-papel-50'}`}
    >
      {fotos.length > 0 && (
        <div className="relative">
          <Foto id={fotos[0]} className={`w-full ${compacta ? 'aspect-[2/1]' : 'aspect-[16/10]'}`} />
          {fotos.length > 1 && (
            <span className="absolute right-3 bottom-3 inline-flex items-center gap-1 color-fijo rounded-full bg-tinta-900/70 px-2.5 py-1
              text-[12px] font-semibold text-papel-50 backdrop-blur">
              <Images className="size-3.5" aria-hidden /> {fotos.length}
            </span>
          )}
        </div>
      )}
      <div className="p-5">
      {fijada && (
        <span className="mb-2 inline-flex items-center gap-1 rounded-full bg-azafran-400/30 px-2.5 py-0.5 text-[12px] font-bold text-azafran-800">
          <Pin className="size-3.5" aria-hidden /> Fijado
        </span>
      )}
      <h3 className="font-display text-[21px] leading-tight font-semibold text-balance">{n.titulo}</h3>
      {n.subtitulo && <p className="mt-1 text-[15px] font-semibold text-tinta-600">{n.subtitulo}</p>}
      <p className={`mt-2 text-[15px] leading-relaxed whitespace-pre-line text-tinta-700 ${compacta ? 'line-clamp-2' : 'line-clamp-4'}`}>
        {compacta ? n.contenido?.replace(/\s+/g, ' ') : n.contenido}
      </p>
      <p className="mt-3 text-[13px] text-tinta-500">
        {n.autorNombre ?? 'La junta'} · {haceCuanto(n.fechaPublicacion ?? n.fechaCreacion!)}
      </p>
      </div>
    </Link>
  )
}
