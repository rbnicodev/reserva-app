import { useQuery } from '@tanstack/react-query'
import { Megaphone } from 'lucide-react'
import { api, pedir } from '../api/cliente'

export const CLAVE_AVISO = ['aviso-general'] as const

/** Mensaje de quien administra la plataforma para todos (p. ej. un corte previsto). Sin mensaje no ocupa nada. */
export function AvisoGeneral({ enLogin }: { enLogin?: boolean }) {
  const { data } = useQuery({
    queryKey: CLAVE_AVISO,
    queryFn: async () => (await pedir(api.GET('/api/plataforma/aviso')))?.texto ?? '',
    // Puede estar programado o caducar: se mira cada minuto mientras la app está a la vista
    staleTime: 60_000,
    refetchInterval: 60_000,
    retry: false,
  })
  if (!data) return null
  const contenido = (
    <>
      <Megaphone className="mt-px size-5 shrink-0" aria-hidden />
      <p className="min-w-0 break-words whitespace-pre-line">{data}</p>
    </>
  )
  if (enLogin) {
    return <div role="status" className="mb-5 flex gap-3 rounded-2xl bg-azafran-200 p-4 text-[14px] leading-snug text-tinta-900">{contenido}</div>
  }
  return (
    <div role="status" className="bg-azafran-200 pt-seguro text-[14px] leading-snug text-tinta-900">
      <div className="mx-auto flex max-w-lg gap-3 px-5 py-3">{contenido}</div>
    </div>
  )
}
