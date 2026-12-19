import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import '@fontsource-variable/fraunces'
import '@fontsource-variable/manrope'
import './styles.css'
import { AuthProvider } from './auth/AuthProvider'
import { ConSesion } from './app/Estructura'
import { MODULOS } from './app/modulos'
import { Login } from './paginas/acceso/Login'
import { CallbackOAuth, RecuperarContrasena, RestablecerContrasena } from './paginas/acceso/Recuperacion'
import { Inicio } from './paginas/Inicio'
import { Cuenta } from './paginas/Cuenta'
import { EnConstruccion } from './paginas/EnConstruccion'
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
import { Tesoreria } from './paginas/pagos/Tesoreria'
import { Libro } from './paginas/pagos/Libro'
import { Movimiento } from './paginas/pagos/Movimiento'
import { Apuntar } from './paginas/pagos/Apuntar'
import { Socio, Socios } from './paginas/pagos/Socios'
import { AjustesTesoreria } from './paginas/pagos/Ajustes'

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, refetchOnWindowFocus: true } },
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
      { path: 'reservas', element: <Reservas /> },
      { path: 'mesas', element: <Mesas /> },
      { path: 'mesas/turno/:id', element: <Turno /> },
      { path: 'mesas/programas', element: <Programas /> },
      { path: 'mesas/programas/:id', element: <Programa /> },
      { path: 'tablon', element: <Tablon /> },
      { path: 'tablon/nueva', element: <NuevaNoticia /> },
      { path: 'tablon/:id', element: <NoticiaDetalle /> },
      { path: 'pagos', element: <Pagos /> },
      { path: 'pagos/gasto', element: <ComunicarGasto /> },
      { path: 'pagos/tesoreria', element: <Tesoreria /> },
      { path: 'pagos/libro', element: <Libro /> },
      { path: 'pagos/movimientos/:id', element: <Movimiento /> },
      { path: 'pagos/apuntar', element: <Apuntar /> },
      { path: 'pagos/socios', element: <Socios /> },
      { path: 'pagos/socios/:id', element: <Socio /> },
      { path: 'pagos/ajustes', element: <AjustesTesoreria /> },
      ...MODULOS.filter((m) => !['/reservas', '/mesas', '/tablon', '/pagos'].includes(m.ruta)).map((m) => ({
        path: m.ruta.slice(1),
        element: <EnConstruccion modulo={m} />,
      })),
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
)
