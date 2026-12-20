import { useState, type ReactNode } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Send } from 'lucide-react'
import { ErrorApi } from '../api/cliente'
import { Aviso, Boton, Tarjeta } from './ui'

export type ResultadoEnvio = { enviados?: number; fallidos?: number }

/**
 * Tarjeta para lanzar a mano un aviso por email que el servidor también envía solo. Pide confirmación en la propia
 * tarjeta (sin diálogos del navegador) y muestra cuántos se enviaron.
 */
export function EnvioAviso({ icono, titulo, descripcion, pregunta, enviar, alEnviar }: {
  icono: ReactNode
  titulo: string
  descripcion: ReactNode
  pregunta: string
  enviar: () => Promise<ResultadoEnvio>
  alEnviar?: () => void
}) {
  const [confirmando, setConfirmando] = useState(false)
  const envio = useMutation({ mutationFn: enviar, onSuccess: alEnviar })
  const r = envio.data

  return (
    <Tarjeta className="space-y-4 p-5">
      <div className="flex gap-3.5">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-papel-200 text-tinta-800">{icono}</span>
        <div className="min-w-0">
          <p className="font-semibold">{titulo}</p>
          <div className="text-[14px] leading-snug text-tinta-600">{descripcion}</div>
        </div>
      </div>
      {envio.error && <Aviso>{envio.error instanceof ErrorApi ? envio.error.message : 'No se ha podido enviar.'}</Aviso>}
      {r && (
        <Aviso tipo={r.fallidos ? 'error' : 'exito'}>
          {!r.enviados ? 'No había nadie a quien avisar.'
            : `${r.enviados === 1 ? 'Enviado 1 email' : `Enviados ${r.enviados} emails`}${r.fallidos ? `; ${r.fallidos} no se pudieron enviar` : ''}.`}
        </Aviso>
      )}
      {confirmando ? (
        <div className="space-y-3 rounded-2xl bg-azafran-200/50 p-4">
          <p className="text-[14px] font-semibold text-tinta-900">{pregunta}</p>
          <div className="flex gap-3">
            <Boton variante="secundario" className="flex-1" onClick={() => setConfirmando(false)}>Cancelar</Boton>
            <Boton className="flex-1" cargando={envio.isPending}
              onClick={() => envio.mutate(undefined, { onSettled: () => setConfirmando(false) })}>
              Sí, enviar
            </Boton>
          </div>
        </div>
      ) : (
        <Boton variante="secundario" bloque icono={<Send className="size-4" aria-hidden />}
          onClick={() => { envio.reset(); setConfirmando(true) }}>
          Enviar ahora
        </Boton>
      )}
    </Tarjeta>
  )
}
