import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { ChevronLeft } from 'lucide-react'

/** Cabecera de sección: título grande y botón de volver opcional. */
export function Cabecera({ titulo, volver, accion }: { titulo: string; volver?: boolean; accion?: ReactNode }) {
  const navigate = useNavigate()
  return (
    <header className="sticky top-0 z-30 bg-papel-100/85 pt-seguro backdrop-blur-xl">
      <div className="mx-auto flex max-w-lg items-end gap-2 px-5 pt-4 pb-3">
        {volver && (
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Volver"
            className="-ml-2 grid size-11 place-items-center rounded-full active:bg-tinta-900/5"
          >
            <ChevronLeft className="size-6" aria-hidden />
          </button>
        )}
        <h1 className="flex-1 text-[30px] leading-tight font-semibold">{titulo}</h1>
        {accion}
      </div>
    </header>
  )
}
