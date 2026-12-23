import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router'
import { ErrorApi } from './api/cliente'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import '@fontsource-variable/fraunces'
import '@fontsource-variable/manrope'
import './styles.css'
import { AuthProvider } from './auth/AuthProvider'
import { ConSesion } from './app/Estructura'
import { Login } from './paginas/acceso/Login'
import { CallbackOAuth, RecuperarContrasena, RestablecerContrasena } from './paginas/acceso/Recuperacion'
import { Inicio } from './paginas/Inicio'
import { Cuenta } from './paginas/Cuenta'
import { Notificaciones } from './paginas/Notificaciones'
import { MisDatos } from './paginas/MisDatos'
import { Reservas } from './paginas/reservas/Reservas'
import { Mesas } from './paginas/mesas/Mesas'
import { Turno } from './paginas/mesas/Turno'
import { Programas } from './paginas/mesas/Programas'
import { Programa } from './paginas/mesas/Programa'
import { Tablon } from './paginas/tablon/Tablon'
import { NoticiaDetalle } from './paginas/tablon/Noticia'
import { NuevaNoticia } from './paginas/tablon/EditorNoticia'
import { Pagos } from './paginas/pagos/Pagos'
import { ComunicarGasto } from './paginas/pagos/ComunicarGasto'
import { Exportar } from './paginas/pagos/Exportar'
import { Tesoreria } from './paginas/pagos/Tesoreria'
import { Libro } from './paginas/pagos/Libro'
import { Movimiento } from './paginas/pagos/Movimiento'
import { Apuntar } from './paginas/pagos/Apuntar'
import { Cobrar } from './paginas/pagos/Cobrar'
import { Existencias } from './paginas/existencias/Existencias'
import { GestionExistencias } from './paginas/existencias/Gestion'
import { Socio, Socios } from './paginas/pagos/Socios'
import { AjustesTesoreria } from './paginas/pagos/Ajustes'
import { Socios as SociosLista } from './paginas/socios/Socios'
import { FichaSocio } from './paginas/socios/Ficha'
import { AltaSocio, EditarSocio } from './paginas/socios/Formulario'
import { Ajustes } from './paginas/ajustes/Ajustes'
import { Asociacion } from './paginas/ajustes/Asociacion'
import { Normas } from './paginas/ajustes/Normas'
import { Roles } from './paginas/ajustes/Roles'
import { Perfiles } from './paginas/ajustes/Perfiles'
import { Plataforma } from './paginas/plataforma/Plataforma'
import { Locales } from './paginas/plataforma/Locales'
import { FichaLocal } from './paginas/plataforma/FichaLocal'
import { EditarLocal, NuevoLocal } from './paginas/plataforma/FormularioLocal'
import { NormasLocal, ValoresComunes } from './paginas/plataforma/NormasLocales'
import { AjustesPlataforma } from './paginas/plataforma/AjustesPlataforma'
import { MensajeParaTodos } from './paginas/plataforma/Mensaje'
import { Registro } from './paginas/plataforma/Registro'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: true,
      // Un 4xx no se arregla reintentando (permisos, datos no válidos…): mejor avisar al momento
      retry: (fallos, error) => fallos < 2 && !(error instanceof ErrorApi && error.estado >= 400 && error.estado < 500),
    },
  },
})

const router = createBrowserRouter([
  { path: '/login', element: <Login /> },
  { path: '/login/callback/:proveedor', element: <CallbackOAuth /> },
  { path: '/recuperar-contrasena', element: <RecuperarContrasena /> },
  // Ruta fija: el backend la usa en el email de recuperación
  { path: '/restablecer-contrasena', element: <RestablecerContrasena /> },
  {
    element: <ConSesion />,
    children: [
      { index: true, element: <Inicio /> },
      { path: 'cuenta', element: <Cuenta /> },
      { path: 'cuenta/datos', element: <MisDatos /> },
      { path: 'cuenta/notificaciones', element: <Notificaciones /> },
      { path: 'reservas', element: <Reservas /> },
      { path: 'mesas', element: <Mesas /> },
      { path: 'mesas/turno/:id', element: <Turno /> },
      { path: 'mesas/programas', element: <Programas /> },
      { path: 'mesas/programas/:id', element: <Programa /> },
      { path: 'tablon', element: <Tablon /> },
      { path: 'tablon/nueva', element: <NuevaNoticia /> },
      { path: 'tablon/:id', element: <NoticiaDetalle /> },
      { path: 'existencias', element: <Existencias /> },
      { path: 'existencias/gestion', element: <GestionExistencias /> },
      { path: 'pagos', element: <Pagos /> },
      { path: 'pagos/gasto', element: <ComunicarGasto /> },
      { path: 'pagos/tesoreria', element: <Tesoreria /> },
      { path: 'pagos/libro', element: <Libro /> },
      { path: 'pagos/movimientos/:id', element: <Movimiento /> },
      { path: 'pagos/apuntar', element: <Apuntar /> },
      { path: 'pagos/cobrar', element: <Cobrar /> },
      { path: 'pagos/socios', element: <Socios /> },
      { path: 'pagos/socios/:id', element: <Socio /> },
      { path: 'pagos/ajustes', element: <AjustesTesoreria /> },
      { path: 'pagos/exportar', element: <Exportar /> },
      { path: 'usuarios', element: <SociosLista /> },
      { path: 'usuarios/nuevo', element: <AltaSocio /> },
      { path: 'usuarios/:id', element: <FichaSocio /> },
      { path: 'usuarios/:id/editar', element: <EditarSocio /> },
      { path: 'ajustes', element: <Ajustes /> },
      { path: 'ajustes/asociacion', element: <Asociacion /> },
      { path: 'ajustes/normas', element: <Normas /> },
      { path: 'ajustes/perfiles', element: <Perfiles /> },
      { path: 'ajustes/roles', element: <Roles /> },
      // Administración de la plataforma: solo el god (ver ConSesion)
      { path: 'plataforma', element: <Plataforma /> },
      { path: 'plataforma/locales', element: <Locales /> },
      { path: 'plataforma/locales/nuevo', element: <NuevoLocal /> },
      { path: 'plataforma/locales/:id', element: <FichaLocal /> },
      { path: 'plataforma/locales/:id/editar', element: <EditarLocal /> },
      { path: 'plataforma/locales/:id/normas', element: <NormasLocal /> },
      { path: 'plataforma/ajustes', element: <AjustesPlataforma /> },
      { path: 'plataforma/mensaje', element: <MensajeParaTodos /> },
      { path: 'plataforma/valores', element: <ValoresComunes /> },
      { path: 'plataforma/registro', element: <Registro /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])

// Al tocar una notificación con la app ya abierta (public/sw.js)
navigator.serviceWorker?.addEventListener('message', (e) => {
  if (e.data?.tipo === 'abrir') void router.navigate(e.data.ruta)
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
)
