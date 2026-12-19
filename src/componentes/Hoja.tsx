import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

/**
 * Hoja inferior (bottom sheet) modal: se abre desde abajo, se cierra con el fondo, la X o Escape.
 * Usa <dialog> para que el foco y la accesibilidad los gestione el navegador.
 */
export function Hoja({ abierta, alCerrar, titulo, children }: {
  abierta: boolean
  alCerrar: () => void
  titulo: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (abierta && !d.open) d.showModal()
    if (!abierta && d.open) d.close()
  }, [abierta])

  return createPortal(
    <dialog
      ref={ref}
      onClose={alCerrar}
      onClick={(e) => e.target === ref.current && alCerrar()}
      aria-label={titulo}
      className="m-0 mt-auto w-full max-w-none bg-transparent p-0 backdrop:bg-tinta-950/45 backdrop:backdrop-blur-[2px]
        open:animate-[subir_260ms_cubic-bezier(0.2,0.8,0.2,1)] sm:mx-auto sm:mb-6 sm:max-w-md"
    >
      <div className="rounded-t-[1.75rem] bg-papel-100 px-5 pt-2 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:rounded-[1.75rem]">
        <div aria-hidden className="mx-auto mb-3 h-1 w-10 rounded-full bg-tinta-900/15" />
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 className="text-[22px] leading-tight font-semibold">{titulo}</h2>
          <button
            type="button"
            onClick={alCerrar}
            aria-label="Cerrar"
            className="-mt-1 -mr-2 grid size-11 shrink-0 place-items-center rounded-full text-tinta-500 active:bg-tinta-900/5"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>
        {abierta && children}
      </div>
    </dialog>,
    document.body,
  )
}
