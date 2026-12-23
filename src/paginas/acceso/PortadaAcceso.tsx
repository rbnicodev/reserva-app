import type { ReactNode } from 'react'
import { AvisoGeneral } from '../../componentes/AvisoGeneral'
import { Logo, Patron } from '../../componentes/marca'

/**
 * Marco de las pantallas sin sesión: cabecera oscura con el logo sobre la celosía
 * y una hoja clara que sube desde abajo con el formulario (cómodo para el pulgar).
 */
export function PortadaAcceso({ lema, children }: { lema?: string; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-tinta-900">
      <header className="relative isolate flex min-h-[34dvh] flex-1 flex-col items-center justify-center overflow-hidden px-6 pt-seguro text-papel-100">
        <Patron className="text-azafran-300 opacity-[0.09]" />
        <div
          aria-hidden
          className="absolute -bottom-24 left-1/2 -z-10 size-80 -translate-x-1/2 rounded-full bg-azafran-500/25 blur-3xl"
        />
        <Logo className="w-48 animate-entrar sm:w-56" />
        {lema && <p className="mt-3 text-[13px] font-medium tracking-[0.2em] text-azafran-200/80 uppercase">{lema}</p>}
      </header>
      <main className="relative -mt-6 rounded-t-[2rem] bg-papel-100 px-6 pt-8 pb-[max(2rem,env(safe-area-inset-bottom))] shadow-flotante">
        <div className="mx-auto w-full max-w-sm animate-entrar">
          <AvisoGeneral enLogin />
          {children}
        </div>
      </main>
    </div>
  )
}
