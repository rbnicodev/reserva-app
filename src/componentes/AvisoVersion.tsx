import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { RefreshCw, X } from 'lucide-react'
import { VERSION_APP } from '../lib/version'

/** La versión publicada: version.json lo genera el build. En desarrollo no existe y no se avisa de nada. */
async function versionPublicada(): Promise<string | null> {
  const r = await fetch('/version.json', { cache: 'no-store' })
  const datos = await r.json() as { version?: string }
  return datos.version ?? null
}

/**
 * Añadida a la pantalla de inicio, la app puede volver de segundo plano con una versión antigua en memoria. Al volver a
 * ella (y cada cuarto de hora) se mira si hay otra. No recarga sola: podría perderse lo que se esté escribiendo.
 */
export function AvisoVersion() {
  const [descartada, setDescartada] = useState<string>()
  const { data } = useQuery({
    queryKey: ['version-publicada'],
    queryFn: versionPublicada,
    staleTime: 60_000,
    refetchInterval: 15 * 60_000,
    retry: false,
  })
  if (!data || data === VERSION_APP || data === descartada) return null
  return (
    <div role="status"
      className="color-fijo fixed inset-x-5 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-40 mx-auto flex max-w-sm animate-entrar items-center
        gap-1 rounded-2xl bg-tinta-900 py-2 pr-1 pl-4 text-papel-50 shadow-flotante
        [body:has(.barra-accion)_&]:bottom-[calc(10.25rem+env(safe-area-inset-bottom))]">
      <p className="min-w-0 flex-1 text-[14px] leading-snug font-semibold">Hay una versión nueva</p>
      <button type="button" onClick={() => window.location.reload()}
        className="flex h-11 items-center gap-1.5 rounded-full bg-azafran-400 px-4 text-[14px] font-semibold text-tinta-900 active:bg-azafran-500">
        <RefreshCw className="size-4" aria-hidden />
        Actualizar
      </button>
      <button type="button" aria-label="Ahora no" onClick={() => setDescartada(data)}
        className="grid size-11 shrink-0 place-items-center text-papel-100/70">
        <X className="size-5" aria-hidden />
      </button>
    </div>
  )
}
