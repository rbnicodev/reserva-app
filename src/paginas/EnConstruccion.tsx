import { Navigate } from 'react-router'
import { Hammer } from 'lucide-react'
import { useAuth } from '../auth/AuthProvider'
import { Cabecera } from '../componentes/Cabecera'
import { Ornamento } from '../componentes/marca'
import type { Modulo } from '../app/modulos'

/** Sección todavía sin hacer. Respeta los permisos como lo hará la sección real. */
export function EnConstruccion({ modulo }: { modulo: Modulo }) {
  const { tiene } = useAuth()
  if (!tiene(...modulo.permisos)) return <Navigate to="/" replace />
  const Icono = modulo.icono
  return (
    <>
      <Cabecera titulo={modulo.titulo} />
      <main className="mx-auto max-w-lg px-5 pt-10 text-center">
        <span className="mx-auto grid size-16 place-items-center rounded-3xl bg-tinta-900 text-azafran-300">
          <Icono className="size-8" aria-hidden />
        </span>
        <p className="mt-5 text-tinta-600">{modulo.resumen}.</p>
        <Ornamento className="mx-auto my-6 max-w-40 text-tinta-400" />
        <p className="inline-flex items-center gap-2 text-[14px] font-semibold text-tinta-500">
          <Hammer className="size-4" aria-hidden /> En construcción
        </p>
      </main>
    </>
  )
}
