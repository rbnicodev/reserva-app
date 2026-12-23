import { Moon, Sun } from 'lucide-react'
import { elegirTema, useTema } from '../lib/tema'

/** Cambia entre claro y oscuro. Para las cabeceras oscuras de inicio. */
export function BotonTema() {
  const oscuro = useTema() === 'oscuro'
  const Icono = oscuro ? Sun : Moon
  const texto = oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'
  return (
    <button type="button" aria-label={texto} title={texto} onClick={() => elegirTema(oscuro ? 'claro' : 'oscuro')}
      className="group -ml-1.5 grid size-11 place-items-center">
      <span className="grid size-8 place-items-center rounded-full bg-papel-100/10 text-azafran-200 ring-1 ring-papel-100/15 group-active:bg-papel-100/20">
        <Icono className="size-4" aria-hidden />
      </span>
    </button>
  )
}
