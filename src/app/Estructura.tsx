import { useEffect } from 'react'
import { NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router'
import { Building2, CircleUserRound, Home, RefreshCw, SlidersHorizontal, WifiOff } from 'lucide-react'
import { useAuth } from '../auth/AuthProvider'
import { Boton } from '../componentes/ui'
import { Logo } from '../componentes/marca'
import { MODULOS } from './modulos'
import { AvisoGeneral } from '../componentes/AvisoGeneral'
import { AvisoVersion } from '../componentes/AvisoVersion'
import { AVISO_DEMO_CADUCADA, ES_DEMO, demoCaducada, olvidarDemo } from '../lib/demo'

/** Exige sesión: sin ella manda al login recordando a dónde se iba. */
export function ConSesion() {
  const { estado, reintentar, yo } = useAuth()
  const location = useLocation()

  if (estado === 'anonimo') return <Navigate to="/login" replace state={{ desde: location.pathname }} />
  if (estado === 'cargando') {
    return (
      <div className="grid min-h-dvh place-items-center bg-tinta-900 text-papel-100">
        <Logo className="w-40 animate-pulse" />
      </div>
    )
  }
  if (estado === 'error') {
    return (
      <div className="grid min-h-dvh place-items-center px-8 text-center">
        <div>
          <WifiOff className="mx-auto size-10 text-tinta-400" aria-hidden />
          <h1 className="mt-4 text-2xl font-semibold">Sin conexión</h1>
          <p className="mt-2 text-tinta-500">No se ha podido contactar con el servidor.</p>
          <Boton className="mt-6" onClick={reintentar} icono={<RefreshCw className="size-4" />}>
            Reintentar
          </Boton>
        </div>
      </div>
    )
  }
  // El god solo tiene la plataforma y su cuenta; los demás, todo menos la plataforma
  const enPlataforma = /^\/plataforma(\/|$)/.test(location.pathname)
  if (yo?.es_god && !enPlataforma && location.pathname !== '/cuenta') return <Navigate to="/plataforma" replace />
  if (!yo?.es_god && enPlataforma) return <Navigate to="/" replace />
  return <EstructuraApp />
}

const PESTANAS_GOD = [
  { ruta: '/plataforma', titulo: 'Inicio', icono: Home },
  { ruta: '/plataforma/locales', titulo: 'Locales', icono: Building2 },
  { ruta: '/plataforma/ajustes', titulo: 'Ajustes', icono: SlidersHorizontal },
  { ruta: '/cuenta', titulo: 'Cuenta', icono: CircleUserRound },
]

/** Contenido arriba y barra de pestañas abajo, al alcance del pulgar. */
function EstructuraApp() {
  const { tiene, salir, yo } = useAuth()
  const navigate = useNavigate()

  // En la demo, a la hora el servidor borra los datos: se cierra la sesión antes de que todo empiece a fallar
  useEffect(() => {
    if (!ES_DEMO) return
    const comprobar = () => {
      if (!demoCaducada()) return
      olvidarDemo()
      void salir().then(() => navigate('/login', { replace: true, state: { aviso: AVISO_DEMO_CADUCADA } }))
    }
    comprobar()
    const id = setInterval(comprobar, 20_000)
    return () => clearInterval(id)
  }, [salir, navigate])
  const pestanas = yo?.es_god ? PESTANAS_GOD : [
    { ruta: '/', titulo: 'Inicio', icono: Home },
    ...MODULOS.filter((m) => m.enBarra && tiene(...m.permisos)).map((m) => ({
      ruta: m.ruta,
      titulo: m.titulo,
      icono: m.icono,
    })),
    { ruta: '/cuenta', titulo: 'Cuenta', icono: CircleUserRound },
  ]

  return (
    <div className={`min-h-dvh ${ES_DEMO ? 'pb-[calc(6rem+env(safe-area-inset-bottom))]' : 'pb-[calc(4.5rem+env(safe-area-inset-bottom))]'}`}>
      <AvisoGeneral />
      <Outlet />
      <AvisoVersion />
      <nav
        aria-label="Secciones"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-tinta-900/8 bg-papel-50/90 pb-seguro backdrop-blur-xl"
      >
        {ES_DEMO && (
          <p className="bg-azafran-300/70 py-1 text-center text-[12px] font-semibold text-tinta-900">
            Demo · datos inventados que se borran a la hora
          </p>
        )}
        <ul className="mx-auto flex max-w-lg">
          {pestanas.map(({ ruta, titulo, icono: Icono }) => (
            <li key={ruta} className="flex-1">
              <NavLink
                to={ruta}
                end={ruta === '/' || ruta === '/plataforma'}
                className={({ isActive }) =>
                  `group flex h-[4.5rem] flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors
                   ${isActive ? 'text-tinta-900' : 'text-tinta-400'}`
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={`grid h-8 w-14 place-items-center rounded-full transition-colors
                        ${isActive ? 'bg-azafran-300/60' : 'group-active:bg-tinta-900/5'}`}
                    >
                      <Icono className="size-[22px]" strokeWidth={isActive ? 2.2 : 1.8} aria-hidden />
                    </span>
                    {titulo}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}

