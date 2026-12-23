import { useState, type FormEvent } from 'react'
import { Bell, IdCard, KeyRound, LogOut } from 'lucide-react'
import { useLocation } from 'react-router'
import { useAuth } from '../auth/AuthProvider'
import { P } from '../auth/permisos'
import { api, ErrorApi, pedir } from '../api/cliente'
import { Aviso, Boton, Campo, FilaEnlace, Tarjeta } from '../componentes/ui'
import { Cabecera } from '../componentes/Cabecera'
import { VERSION_APP } from '../lib/version'
import { useConfiguracionPush } from './Notificaciones'

export function Cuenta() {
  const { yo, salir, tiene } = useAuth()
  const notificaciones = useConfiguracionPush().data?.disponible
  const [saliendo, setSaliendo] = useState(false)
  const datosGuardados = (useLocation().state as { datosGuardados?: boolean } | null)?.datosGuardados
  const iniciales = (yo?.nombre ?? yo?.email ?? '?')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('')

  return (
    <>
      <Cabecera titulo="Cuenta" />
      <main className="mx-auto max-w-lg space-y-4 px-5">
        <Tarjeta className="flex items-center gap-4 p-5">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-tinta-900 font-display text-xl font-semibold text-azafran-300">
            {iniciales}
          </span>
          <div className="min-w-0">
            <p className="truncate font-display text-xl font-semibold">{yo?.nombre ?? (yo?.es_god ? 'Administrador' : 'Socio')}</p>
            <p className="truncate text-[14px] text-tinta-500">{yo?.email}</p>
            {yo?.local_nombre && <p className="truncate text-[13px] font-semibold text-azafran-700">{yo.local_nombre}</p>}
          </div>
        </Tarjeta>

        {datosGuardados && <Aviso tipo="exito">Datos guardados.</Aviso>}

        {!yo?.es_god && (
          <Tarjeta className="divide-y divide-tinta-900/6 overflow-hidden">
            <FilaEnlace a="/cuenta/datos" icono={<IdCard className="size-5" aria-hidden />} titulo="Mis datos"
              detalle="Nombre, teléfono, DNI, dirección" />
            {notificaciones && (
              <FilaEnlace a="/cuenta/notificaciones" icono={<Bell className="size-5" aria-hidden />} titulo="Notificaciones"
                detalle="Avisos en este dispositivo" />
            )}
          </Tarjeta>
        )}

        {/* Única excepción a que el administrador de la plataforma no vea datos de socios */}
        {!yo?.es_god && tiene(P.ADMIN_PERFILES) && (
          <p className="px-1 text-[13px] leading-snug text-tinta-500">
            Como administras el local, la persona responsable de la app puede ver tu nombre y tu email para contactar contigo.
          </p>
        )}

        <CambiarContrasena />

        <Boton
          variante="secundario"
          bloque
          cargando={saliendo}
          icono={<LogOut className="size-5" aria-hidden />}
          className="!text-alhena-600"
          onClick={async () => {
            setSaliendo(true)
            await salir()
          }}
        >
          Cerrar sesión
        </Boton>

        {/* Para que un socio pueda decir cuál ve si se le quedó abierta una antigua */}
        <div className="pt-2 pb-6 text-center text-[13px] text-tinta-500">
          <p>Versión {VERSION_APP}</p>
          <p>
            Desarrollado por{' '}
            <a href="https://github.com/rbnicodev" target="_blank" rel="noopener noreferrer"
              className="inline-block py-2 font-semibold text-tinta-800">
              rbnicodev
            </a>
          </p>
        </div>
      </main>
    </>
  )
}

function CambiarContrasena() {
  const [abierto, setAbierto] = useState(false)
  const [actual, setActual] = useState('')
  const [nueva, setNueva] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [resultado, setResultado] = useState<{ ok: boolean; texto: string }>()

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setEnviando(true)
    setResultado(undefined)
    try {
      await pedir(api.PUT('/api/auth/password', { body: { password_actual: actual, password_nueva: nueva } }))
      setResultado({ ok: true, texto: 'Contraseña cambiada.' })
      setActual('')
      setNueva('')
      setAbierto(false)
    } catch (err) {
      setResultado({ ok: false, texto: err instanceof ErrorApi ? err.message : 'No se ha podido cambiar.' })
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Tarjeta className="overflow-hidden">
      <button
        type="button"
        onClick={() => setAbierto((a) => !a)}
        aria-expanded={abierto}
        className="flex min-h-14 w-full items-center gap-3.5 px-4 py-3 text-left active:bg-tinta-900/4"
      >
        <span className="grid size-10 place-items-center rounded-xl bg-papel-200 text-tinta-800">
          <KeyRound className="size-5" aria-hidden />
        </span>
        <span className="flex-1 font-semibold">Cambiar contraseña</span>
      </button>
      {resultado && !abierto && (
        <div className="px-4 pb-4">
          <Aviso tipo={resultado.ok ? 'exito' : 'error'}>{resultado.texto}</Aviso>
        </div>
      )}
      {abierto && (
        <form onSubmit={enviar} className="space-y-4 border-t border-tinta-900/8 p-4" noValidate>
          {resultado && !resultado.ok && <Aviso>{resultado.texto}</Aviso>}
          <Campo
            etiqueta="Contraseña actual"
            name="actual"
            type="password"
            autoComplete="current-password"
            value={actual}
            onChange={(e) => setActual(e.target.value)}
          />
          <Campo
            etiqueta="Contraseña nueva"
            name="nueva"
            type="password"
            autoComplete="new-password"
            ayuda="Mínimo 8 caracteres."
            value={nueva}
            onChange={(e) => setNueva(e.target.value)}
          />
          <Boton type="submit" bloque cargando={enviando} disabled={!actual || nueva.length < 8}>
            Guardar
          </Boton>
        </form>
      )}
    </Tarjeta>
  )
}
