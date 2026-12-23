import { History, ListChecks, Mail, Megaphone } from 'lucide-react'
import { Aviso, Boton, FilaEnlace, Tarjeta } from '../../componentes/ui'
import { BotonTema } from '../../componentes/BotonTema'
import { Logo, Patron } from '../../componentes/marca'
import { haceCuanto } from '../../lib/fechas'
import { VERSION_APP } from '../../lib/version'
import { useAuth } from '../../auth/AuthProvider'
import { Seccion } from '../pagos/comun'
import { useMensaje, useProbarCorreo, useResumen } from './api'
import { FilaLocal } from './Locales'
import { resumenMensaje } from './Mensaje'
import { plural, SinDatos, tamano } from './comun'

/** Portada del god: cómo está la plataforma y qué local necesita algo. */
export function Plataforma() {
  const consulta = useResumen()
  const { data } = consulta
  const { data: mensaje } = useMensaje()
  const locales = data?.locales ?? []
  const activos = locales.filter((l) => l.activo)
  const sinAdministrador = activos.filter((l) => l.administrador !== 'ACTIVO')

  return (
    <>
      <header className="relative isolate overflow-hidden rounded-b-[2rem] bg-tinta-900 px-5 pt-[calc(env(safe-area-inset-top)+1rem)] pb-7 text-papel-100">
        <Patron className="text-azafran-300 opacity-[0.08]" />
        <div className="mx-auto flex max-w-lg items-center justify-between">
          <div className="flex items-center gap-2">
            <BotonTema />
            <Logo className="w-20 text-papel-100" />
          </div>
          <span className="rounded-full bg-papel-100/10 px-3 py-1 text-[12px] font-semibold text-azafran-200 ring-1 ring-papel-100/15">
            Administración
          </span>
        </div>
        <div className="mx-auto mt-7 max-w-lg">
          <h1 className="text-[34px] leading-[1.1] font-semibold">Plataforma</h1>
          <dl className="mt-5 grid grid-cols-3 gap-2">
            <Dato nombre={activos.length === 1 ? 'Local activo' : 'Locales activos'} valor={data && String(activos.length)} />
            <Dato nombre="Socios" valor={data && locales.reduce((n, l) => n + (l.socios ?? 0), 0).toLocaleString('es-ES')} />
            <Dato nombre="Fotos y PDF" valor={data && tamano(locales.reduce((n, l) => n + (l.bytesAdjuntos ?? 0), 0))} />
          </dl>
        </div>
      </header>

      <main className="mx-auto max-w-lg space-y-7 px-5 pt-6 pb-8">
        {sinAdministrador.length > 0 && (
          <Seccion titulo="Necesitan administrador">
            <Tarjeta className="divide-y divide-tinta-900/6 overflow-hidden">
              {sinAdministrador.map((l) => <FilaLocal key={l.localId} local={l} />)}
            </Tarjeta>
          </Seccion>
        )}

        <Tarjeta className="divide-y divide-tinta-900/6 overflow-hidden">
          <FilaEnlace a="/plataforma/mensaje" icono={<Megaphone className="size-5" aria-hidden />} titulo="Mensaje para todos"
            detalle={resumenMensaje(mensaje)} />
          <FilaEnlace a="/plataforma/valores" icono={<ListChecks className="size-5" aria-hidden />} titulo="Normas comunes"
            detalle="Con las que empieza cada local nuevo" />
          <FilaEnlace a="/plataforma/registro" icono={<History className="size-5" aria-hidden />} titulo="Registro de cambios"
            detalle="Lo que se ha tocado desde aquí" />
        </Tarjeta>

        {data ? (
          <Seccion titulo="Sistema">
            <Tarjeta className="p-5">
              <dl className="space-y-2.5 text-[14px]">
                <Linea nombre="Versión de la app" valor={VERSION_APP} />
                <Linea nombre="Versión del servidor" valor={data.version} />
                <Linea nombre="En marcha desde" valor={data.arrancadoEn && haceCuanto(data.arrancadoEn)} />
                <Linea nombre="Base de datos" valor={tamano(data.tamanoBaseDatos)} />
                <Linea nombre="Última migración" valor={data.migracion} />
              </dl>
              <PruebaCorreo />
            </Tarjeta>
          </Seccion>
        ) : <SinDatos consulta={consulta} />}

        <p className="px-1 text-[13px] leading-snug text-tinta-500">
          Aquí solo se ven totales. Los datos de los socios, sus reservas y las cuentas son de cada local
          {data && ` (${plural(locales.length, 'local', 'locales')} en total)`}.
        </p>
      </main>
    </>
  )
}

function Dato({ nombre, valor }: { nombre: string; valor?: string }) {
  return (
    <div className="flex flex-col-reverse justify-end rounded-2xl bg-papel-100/8 px-3 py-3 ring-1 ring-papel-100/10">
      <dt className="text-[12px] leading-tight text-papel-100/70">{nombre}</dt>
      <dd className="font-display text-[22px] leading-tight font-semibold text-azafran-300 tabular-nums">{valor ?? '–'}</dd>
    </div>
  )
}

function Linea({ nombre, valor }: { nombre: string; valor?: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="shrink-0 text-tinta-500">{nombre}</dt>
      <dd className="min-w-0 text-right font-semibold break-words">{valor || '–'}</dd>
    </div>
  )
}

function PruebaCorreo() {
  const { yo } = useAuth()
  const probar = useProbarCorreo()
  return (
    <div className="mt-5 space-y-3">
      {probar.isSuccess && <Aviso tipo="exito">Enviado a {yo?.email}. Mira también en spam.</Aviso>}
      {probar.error && <Aviso>{probar.error.message}</Aviso>}
      <Boton variante="secundario" bloque cargando={probar.isPending} icono={<Mail className="size-5" aria-hidden />}
        onClick={() => probar.mutate()}>
        Enviarme un correo de prueba
      </Boton>
    </div>
  )
}
