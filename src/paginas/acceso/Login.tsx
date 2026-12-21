import { useState, type FormEvent } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, Navigate, useLocation } from 'react-router'
import { useAuth } from '../../auth/AuthProvider'
import { api, ErrorApi, pedir } from '../../api/cliente'
import { dispositivoId } from '../../auth/sesion'
import { Aviso, Boton, Campo } from '../../componentes/ui'
import { Ornamento } from '../../componentes/marca'
import { PortadaAcceso } from './PortadaAcceso'
import { CUENTAS_DEMO, ES_DEMO, marcarInicioDemo } from '../../lib/demo'

const PROVEEDORES = [
  { id: 'google', nombre: 'Google', ruta: '/api/auth/oauth/google/login' },
  { id: 'apple', nombre: 'Apple', ruta: '/api/auth/oauth/apple/login' },
] as const

export const CLAVE_STATE_OAUTH = 'aljawas.oauth.state'

export function Login() {
  const { estado, entrar } = useAuth()
  const estadoRuta = useLocation().state as { desde?: string; aviso?: string } | null
  const destino = estadoRuta?.desde ?? '/'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string>()
  const [enviando, setEnviando] = useState(false)
  const [proveedorCargando, setProveedorCargando] = useState<string>()
  const [entrandoDemo, setEntrandoDemo] = useState<keyof typeof CUENTAS_DEMO>()
  // Solo se muestran los proveedores con credenciales en el backend; mientras carga (o si falla), ninguno
  const { data: configurados = [] } = useQuery({
    queryKey: ['oauth', 'proveedores'],
    queryFn: () => pedir(api.GET('/api/auth/oauth/proveedores')),
    staleTime: Infinity,
    retry: false,
  })
  const proveedores = PROVEEDORES.filter((p) => configurados.includes(p.id))

  if (estado === 'autenticado') return <Navigate to={destino} replace />

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setError(undefined)
    setEnviando(true)
    try {
      await entrar(email.trim(), password)
    } catch (err) {
      setError(err instanceof ErrorApi ? err.message : 'No se ha podido iniciar sesión.')
      setEnviando(false)
    }
  }

  async function entrarEnDemo(como: keyof typeof CUENTAS_DEMO) {
    setError(undefined)
    setEntrandoDemo(como)
    try {
      await entrar(CUENTAS_DEMO[como].email, CUENTAS_DEMO[como].password)
      marcarInicioDemo()
    } catch (err) {
      setError(err instanceof ErrorApi ? err.message : 'No se ha podido abrir la demo.')
      setEntrandoDemo(undefined)
    }
  }

  if (ES_DEMO) {
    return (
      <PortadaAcceso lema="Demo de la app">
        <h1 className="text-[28px] leading-tight font-semibold">Pruébala</h1>
        <p className="mt-1 text-tinta-500">
          Entra en una peña inventada, solo para ti. Toca lo que quieras: dentro de una hora se borra todo y no se
          envía ningún correo.
        </p>
        <div className="mt-6 space-y-3">
          {error ? <Aviso>{error}</Aviso> : estadoRuta?.aviso && <Aviso>{estadoRuta.aviso}</Aviso>}
          <Boton
            bloque
            cargando={entrandoDemo === 'socio'}
            disabled={entrandoDemo !== undefined}
            onClick={() => entrarEnDemo('socio')}
          >
            Entrar como socio
          </Boton>
          <Boton
            bloque
            variante="secundario"
            cargando={entrandoDemo === 'junta'}
            disabled={entrandoDemo !== undefined}
            onClick={() => entrarEnDemo('junta')}
          >
            Entrar como junta
          </Boton>
        </div>
        <p className="mt-6 text-center text-[13px] leading-relaxed text-tinta-500">
          Como socio ves lo que ve cualquier socio: reservar, comidas, tablón y tu cuenta. Como junta, además, la
          tesorería, las existencias, los socios y los ajustes.
        </p>
      </PortadaAcceso>
    )
  }

  async function conProveedor(p: (typeof PROVEEDORES)[number]) {
    setError(undefined)
    setProveedorCargando(p.id)
    try {
      const datos = await pedir(api.GET(p.ruta, { params: { query: { dispositivo_id: dispositivoId() } } }))
      sessionStorage.setItem(CLAVE_STATE_OAUTH, datos.state!)
      window.location.assign(datos.login_url!)
    } catch (err) {
      setError(err instanceof ErrorApi ? err.message : `No se ha podido conectar con ${p.nombre}.`)
      setProveedorCargando(undefined)
    }
  }

  return (
    <PortadaAcceso lema="Reservas del local">
      <h1 className="text-[28px] leading-tight font-semibold">Bienvenido</h1>
      <p className="mt-1 text-tinta-500">Entra con tu cuenta de socio.</p>

      <form onSubmit={enviar} className="mt-6 space-y-4" noValidate>
        {error ? <Aviso>{error}</Aviso> : estadoRuta?.aviso && <Aviso tipo="exito">{estadoRuta.aviso}</Aviso>}
        <Campo
          etiqueta="Email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Campo
          etiqueta="Contraseña"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <div className="-mt-1 text-right">
          <Link to="/recuperar-contrasena" className="inline-block py-2 text-[14px] font-semibold text-azafran-700">
            ¿Has olvidado la contraseña?
          </Link>
        </div>
        <Boton type="submit" bloque cargando={enviando} disabled={!email || !password}>
          Entrar
        </Boton>
      </form>

      {proveedores.length > 0 && (
        <>
          <Ornamento className="my-6 text-tinta-500" />
          <div className={`grid gap-3 ${proveedores.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
            {proveedores.map((p) => (
              <Boton
                key={p.id}
                variante="secundario"
                cargando={proveedorCargando === p.id}
                disabled={proveedorCargando !== undefined}
                onClick={() => conProveedor(p)}
                icono={<IconoProveedor id={p.id} />}
              >
                {proveedores.length > 1 ? p.nombre : `Entrar con ${p.nombre}`}
              </Boton>
            ))}
          </div>
        </>
      )}
      <p className="mt-6 text-center text-[13px] leading-relaxed text-tinta-500">
        ¿Aún no tienes cuenta? Pídesela a la junta del local.
      </p>
    </PortadaAcceso>
  )
}

function IconoProveedor({ id }: { id: string }) {
  if (id === 'google') {
    return (
      <svg viewBox="0 0 24 24" className="size-5" aria-hidden>
        <path fill="#4285F4" d="M22.6 12.2c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2.1-1.9 3.3-4.8 3.3-8z" />
        <path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23z" />
        <path fill="#FBBC05" d="M5.8 14.2a6.6 6.6 0 0 1 0-4.3V7.1H2.1a11 11 0 0 0 0 9.9l3.7-2.8z" />
        <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2.1 7.1l3.7 2.8C6.7 7.3 9.1 5.4 12 5.4z" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden>
      <path d="M16.4 12.6c0-2.6 2.1-3.8 2.2-3.9a4.8 4.8 0 0 0-3.8-2c-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9a5 5 0 0 0-4.2 2.6c-1.8 3.1-.5 7.7 1.3 10.2.8 1.2 1.8 2.6 3.1 2.6 1.2-.1 1.7-.8 3.2-.8s1.9.8 3.2.8c1.3 0 2.2-1.2 3-2.5a10 10 0 0 0 1.4-2.8 4.3 4.3 0 0 1-2.1-4.2zM13.9 5.1c.7-.8 1.2-2 1-3.1-1 0-2.2.7-2.9 1.5-.6.7-1.2 1.9-1 3 1.1.1 2.2-.6 2.9-1.4z" />
    </svg>
  )
}
