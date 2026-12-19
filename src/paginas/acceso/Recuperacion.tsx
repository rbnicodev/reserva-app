import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { ArrowLeft, MailCheck } from 'lucide-react'
import { api, ErrorApi, pedir } from '../../api/cliente'
import { useAuth } from '../../auth/AuthProvider'
import { dispositivoId } from '../../auth/sesion'
import { Aviso, Boton, Campo, Cargando } from '../../componentes/ui'
import { PortadaAcceso } from './PortadaAcceso'
import { CLAVE_STATE_OAUTH } from './Login'

function mensajeDe(err: unknown, porDefecto: string) {
  return err instanceof ErrorApi ? err.message : porDefecto
}

function VolverAlLogin() {
  return (
    <Link to="/login" className="mt-6 flex min-h-12 items-center justify-center gap-2 text-[15px] font-semibold text-tinta-700">
      <ArrowLeft className="size-4" aria-hidden /> Volver a iniciar sesión
    </Link>
  )
}

export function RecuperarContrasena() {
  const [email, setEmail] = useState('')
  const [enviado, setEnviado] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string>()

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setError(undefined)
    setEnviando(true)
    try {
      await pedir(api.POST('/api/auth/recuperar-contrasena', { body: { email: email.trim() } }))
      setEnviado(true)
    } catch (err) {
      setError(mensajeDe(err, 'No se ha podido enviar el email.'))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <PortadaAcceso>
      {enviado ? (
        <div className="text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-azafran-200 text-azafran-700">
            <MailCheck className="size-7" aria-hidden />
          </span>
          <h1 className="mt-4 text-[26px] font-semibold">Revisa tu correo</h1>
          <p className="mt-2 text-tinta-600">
            Si <strong className="font-semibold text-tinta-900">{email}</strong> está registrado, te llegará un enlace para
            elegir una contraseña nueva. Caduca en una hora.
          </p>
        </div>
      ) : (
        <>
          <h1 className="text-[28px] leading-tight font-semibold">Recuperar contraseña</h1>
          <p className="mt-1 text-tinta-500">Te enviaremos un enlace para crear una nueva.</p>
          <form onSubmit={enviar} className="mt-6 space-y-4" noValidate>
            {error && <Aviso>{error}</Aviso>}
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
            <Boton type="submit" bloque cargando={enviando} disabled={!email.includes('@')}>
              Enviar enlace
            </Boton>
          </form>
        </>
      )}
      <VolverAlLogin />
    </PortadaAcceso>
  )
}

export function RestablecerContrasena() {
  const token = useSearchParams()[0].get('token') ?? ''
  const navigate = useNavigate()
  const [nueva, setNueva] = useState('')
  const [repetida, setRepetida] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string>()
  const noCoinciden = repetida.length > 0 && nueva !== repetida

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setError(undefined)
    setEnviando(true)
    try {
      await pedir(api.POST('/api/auth/restablecer-contrasena', { body: { token, password_nueva: nueva } }))
      navigate('/login', { replace: true, state: { aviso: 'Contraseña cambiada. Ya puedes entrar.' } })
    } catch (err) {
      setError(mensajeDe(err, 'No se ha podido cambiar la contraseña.'))
      setEnviando(false)
    }
  }

  return (
    <PortadaAcceso>
      <h1 className="text-[28px] leading-tight font-semibold">Nueva contraseña</h1>
      {!token ? (
        <div className="mt-6">
          <Aviso>El enlace no es válido. Pide uno nuevo desde «¿Has olvidado la contraseña?».</Aviso>
        </div>
      ) : (
        <form onSubmit={enviar} className="mt-6 space-y-4" noValidate>
          {error && <Aviso>{error}</Aviso>}
          <Campo
            etiqueta="Contraseña nueva"
            name="nueva"
            type="password"
            autoComplete="new-password"
            ayuda="Mínimo 8 caracteres."
            value={nueva}
            onChange={(e) => setNueva(e.target.value)}
          />
          <Campo
            etiqueta="Repítela"
            name="repetida"
            type="password"
            autoComplete="new-password"
            error={noCoinciden ? 'No coinciden.' : undefined}
            value={repetida}
            onChange={(e) => setRepetida(e.target.value)}
          />
          <Boton type="submit" bloque cargando={enviando} disabled={nueva.length < 8 || nueva !== repetida}>
            Guardar contraseña
          </Boton>
        </form>
      )}
      <VolverAlLogin />
    </PortadaAcceso>
  )
}

const CALLBACKS = {
  google: '/api/auth/oauth/google/callback',
  apple: '/api/auth/oauth/apple/callback',
  facebook: '/api/auth/oauth/facebook/callback',
} as const

/** Vuelta del proveedor OAuth: canjea el code en el backend y abre la sesión. */
export function CallbackOAuth() {
  const { proveedor } = useParams()
  const [params] = useSearchParams()
  const { iniciarConTokens } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState<string>()
  const hecho = useRef(false) // el code solo vale una vez (StrictMode monta dos veces)

  useEffect(() => {
    if (hecho.current) return
    hecho.current = true
    const code = params.get('code')
    const state = params.get('state')
    const esperado = sessionStorage.getItem(CLAVE_STATE_OAUTH)
    sessionStorage.removeItem(CLAVE_STATE_OAUTH)
    const ruta = CALLBACKS[proveedor as keyof typeof CALLBACKS]

    if (params.get('error') || !code || !state || !ruta) {
      setError('Se ha cancelado el inicio de sesión.')
      return
    }
    if (state !== esperado) {
      setError('La respuesta del proveedor no corresponde a este intento. Vuelve a intentarlo.')
      return
    }
    pedir(api.POST(ruta, { body: { code, state, dispositivo_id: dispositivoId() } }))
      .then((s) => {
        iniciarConTokens(s.access_token!, s.refresh_token!)
        navigate('/', { replace: true })
      })
      .catch((err) => setError(mensajeDe(err, 'No se ha podido iniciar sesión.')))
  }, [params, proveedor, iniciarConTokens, navigate])

  return (
    <PortadaAcceso>
      {error ? (
        <>
          <Aviso>{error}</Aviso>
          <VolverAlLogin />
        </>
      ) : (
        <Cargando texto="Iniciando sesión…" />
      )}
    </PortadaAcceso>
  )
}
