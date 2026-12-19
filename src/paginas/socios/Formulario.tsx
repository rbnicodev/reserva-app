import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { useAuth } from '../../auth/AuthProvider'
import { P } from '../../auth/permisos'
import { ErrorApi } from '../../api/cliente'
import { Cabecera } from '../../componentes/Cabecera'
import { Aviso, Boton, Campo, Cargando } from '../../componentes/ui'
import { BarraAccion, Seccion, Selector } from '../pagos/comun'
import { hoy } from '../../lib/fechas'
import { useActualizarSocio, useCrearSocio, useFichaSocio, usePerfiles, type Socio } from './api'

type Valores = Record<
  'nombre' | 'email' | 'perfilId' | 'numeroSocio' | 'telefono' | 'dni' | 'fechaNacimiento' | 'direccion' | 'codigoPostal'
  | 'localidad' | 'provincia' | 'fechaAlta',
  string
>

const vacio: Valores = {
  nombre: '', email: '', perfilId: '', numeroSocio: '', telefono: '', dni: '', fechaNacimiento: '', direccion: '',
  codigoPostal: '', localidad: '', provincia: '', fechaAlta: '',
}

function desde(s: Socio): Valores {
  const v = { ...vacio }
  for (const k of Object.keys(vacio) as (keyof Valores)[]) v[k] = s[k] == null ? '' : String(s[k])
  return v
}

/** Qué campo señala cada error del backend. */
const CAMPO_DEL_ERROR: Record<string, keyof Valores> = {
  USUARIO_DUPLICADO: 'email',
  DNI_INVALIDO: 'dni',
  DNI_DUPLICADO: 'dni',
  NUMERO_SOCIO_DUPLICADO: 'numeroSocio',
  NUMERO_SOCIO_INVALIDO: 'numeroSocio',
  FECHA_INVALIDA: 'fechaNacimiento',
  PERFIL_INVALIDO: 'perfilId',
  PERFIL_REQUERIDO: 'perfilId',
}

export function AltaSocio() {
  const { tiene } = useAuth()
  if (!tiene(P.USUARIOS_CREAR)) return <Navigate to="/usuarios" replace />
  return <Formulario />
}

export function EditarSocio() {
  const id = Number(useParams().id)
  const { tiene } = useAuth()
  const { data, isLoading } = useFichaSocio(id)
  if (!tiene(P.USUARIOS_EDITAR)) return <Navigate to={`/usuarios/${id}`} replace />
  if (isLoading || !data) return <><Cabecera titulo="Editar socio" volver /><Cargando /></>
  return <Formulario socio={data} />
}

function Formulario({ socio }: { socio?: Socio }) {
  const navigate = useNavigate()
  const perfiles = usePerfiles()
  const crear = useCrearSocio()
  const actualizar = useActualizarSocio()
  const [v, setV] = useState<Valores>(() => (socio ? desde(socio) : { ...vacio, fechaAlta: hoy() }))
  const [error, setError] = useState<{ campo?: keyof Valores; texto: string }>()
  const enviando = crear.isPending || actualizar.isPending

  const cambiar = (k: keyof Valores) => (e: { target: { value: string } }) => {
    setV((a) => ({ ...a, [k]: e.target.value }))
    if (error?.campo === k) setError(undefined)
  }
  const errorDe = (k: keyof Valores) => (error?.campo === k ? error.texto : undefined)

  async function guardar(e: FormEvent) {
    e.preventDefault()
    setError(undefined)
    const datos = {
      ...v,
      perfilId: v.perfilId ? Number(v.perfilId) : undefined,
      numeroSocio: v.numeroSocio ? Number(v.numeroSocio) : undefined,
      fechaNacimiento: v.fechaNacimiento || undefined,
      fechaAlta: v.fechaAlta || undefined,
    }
    try {
      if (socio) {
        await actualizar.mutateAsync({ id: socio.id!, datos })
        navigate(-1)
      } else {
        const nuevo = await crear.mutateAsync(datos)
        navigate(`/usuarios/${nuevo.id}`, { replace: true, state: { creado: true } })
      }
    } catch (err) {
      const e = err as ErrorApi
      const campo = CAMPO_DEL_ERROR[e.codigo]
      setError({ campo, texto: e.message })
      // El campo con el error puede quedar bajo la barra de acción: se lleva a la vista
      const el = campo ? document.getElementById(campo === 'perfilId' ? 'perfil' : campo) : null
      if (el) {
        el.scrollIntoView({ block: 'center', behavior: 'smooth' })
        el.focus({ preventScroll: true })
      } else window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  const listo = v.nombre.trim() && v.email.trim() && v.perfilId

  return (
    <>
      <Cabecera titulo={socio ? 'Editar socio' : 'Alta de socio'} volver />
      <form onSubmit={guardar} className="mx-auto max-w-lg space-y-6 px-5 pb-40" noValidate>
        {error && !error.campo && <Aviso>{error.texto}</Aviso>}

        <Seccion titulo="Socio">
          <div className="space-y-4">
            <Campo etiqueta="Nombre y apellidos" name="nombre" autoComplete="off" value={v.nombre} onChange={cambiar('nombre')} required />
            <Campo etiqueta="Email" name="email" type="email" inputMode="email" autoComplete="off" value={v.email}
              onChange={cambiar('email')} error={errorDe('email')}
              ayuda={socio ? undefined : 'Le llegará un enlace para poner su contraseña.'} />
            <Selector id="perfil" etiqueta="Perfil" valor={v.perfilId} alCambiar={(x) => cambiar('perfilId')({ target: { value: x } })}>
              <option value="" disabled>Elige un perfil</option>
              {perfiles.data?.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
            </Selector>
            {errorDe('perfilId') && <p className="-mt-2 text-[13px] text-alhena-600">{errorDe('perfilId')}</p>}
            <div className="grid grid-cols-2 gap-3">
              <Campo etiqueta="Nº de socio" name="numeroSocio" inputMode="numeric" value={v.numeroSocio}
                onChange={(e) => cambiar('numeroSocio')({ target: { value: e.target.value.replace(/\D/g, '') } })}
                placeholder={socio ? '' : 'Siguiente'} error={errorDe('numeroSocio')} />
              <Campo etiqueta="Fecha de alta" name="fechaAlta" type="date" value={v.fechaAlta} onChange={cambiar('fechaAlta')} />
            </div>
          </div>
        </Seccion>

        <Seccion titulo="Datos personales">
          <div className="space-y-4">
            <Campo etiqueta="Teléfono" name="telefono" type="tel" inputMode="tel" autoComplete="off" value={v.telefono} onChange={cambiar('telefono')} />
            <div className="grid grid-cols-2 gap-3">
              <Campo etiqueta="DNI / NIE" name="dni" autoComplete="off" autoCapitalize="characters" value={v.dni}
                onChange={cambiar('dni')} error={errorDe('dni')} />
              <Campo etiqueta="Nacimiento" name="fechaNacimiento" type="date" value={v.fechaNacimiento}
                onChange={cambiar('fechaNacimiento')} error={errorDe('fechaNacimiento')} />
            </div>
            <Campo etiqueta="Dirección" name="direccion" autoComplete="off" placeholder="Calle, número, piso" value={v.direccion} onChange={cambiar('direccion')} />
            <div className="grid grid-cols-[7rem_1fr] gap-3">
              <Campo etiqueta="C.P." name="codigoPostal" inputMode="numeric" autoComplete="off" value={v.codigoPostal} onChange={cambiar('codigoPostal')} />
              <Campo etiqueta="Localidad" name="localidad" autoComplete="off" value={v.localidad} onChange={cambiar('localidad')} />
            </div>
            <Campo etiqueta="Provincia" name="provincia" autoComplete="off" value={v.provincia} onChange={cambiar('provincia')} />
            <p className="px-1 text-[13px] text-tinta-500">
              Son los datos del libro de socios que pide el registro de asociaciones. Solo los ve la junta.
            </p>
          </div>
        </Seccion>

        <BarraAccion>
          <Boton type="submit" bloque cargando={enviando} disabled={!listo}>
            {socio ? 'Guardar cambios' : 'Dar de alta'}
          </Boton>
        </BarraAccion>
      </form>
    </>
  )
}
