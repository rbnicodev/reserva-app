import { Navigate } from 'react-router'
import { KeyRound, Landmark, ScrollText, ShieldCheck, Wallet } from 'lucide-react'
import { useAuth } from '../../auth/AuthProvider'
import { P } from '../../auth/permisos'
import { Cabecera } from '../../componentes/Cabecera'
import { FilaEnlace, Tarjeta } from '../../componentes/ui'
import { useMiLocal } from './api'

/** Portada de ajustes: la asociación, las normas del local, los perfiles y la tesorería. */
export function Ajustes() {
  const { tiene } = useAuth()
  const { data: local } = useMiLocal()
  if (!tiene(P.ADMIN_PARAMETROS)) return <Navigate to="/" replace />

  return (
    <>
      <Cabecera titulo="Ajustes del local" volver />
      <main className="mx-auto max-w-lg space-y-4 px-5 pb-8">
        <Tarjeta className="divide-y divide-tinta-900/6 overflow-hidden">
          <FilaEnlace a="/ajustes/asociacion" icono={<Landmark className="size-5" />} titulo="La asociación"
            detalle={local ? [local.nombre, local.nif].filter(Boolean).join(' · ') : 'Nombre, domicilio, NIF y registro'} />
          <FilaEnlace a="/ajustes/normas" icono={<ScrollText className="size-5" />} titulo="Normas"
            detalle="Aforo de mesas, plazos y acceso" />
          {tiene(P.ADMIN_PERFILES) && (
            <FilaEnlace a="/ajustes/perfiles" icono={<ShieldCheck className="size-5" />} titulo="Perfiles"
              detalle="Qué puede hacer cada socio" />
          )}
          {tiene(P.ADMIN_PERFILES) && (
            <FilaEnlace a="/ajustes/roles" icono={<KeyRound className="size-5" />} titulo="Roles"
              detalle="Qué permite cada rol de los perfiles" />
          )}
          {tiene(P.PAGOS_PROCESAR) && (
            <FilaEnlace a="/pagos/ajustes" icono={<Wallet className="size-5" />} titulo="Tesorería"
              detalle="Cuota mensual, cuentas y categorías" />
          )}
        </Tarjeta>
      </main>
    </>
  )
}
