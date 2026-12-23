import { useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { Cabecera } from '../../componentes/Cabecera'
import { Aviso, Boton, Campo } from '../../componentes/ui'
import { AreaTexto, BarraAccion, Seccion } from '../pagos/comun'
import { useCrearLocal, useEditarLocal, useLocal, type Local } from './api'
import { SinDatos } from './comun'

const arriba = () => window.scrollTo({ top: 0, behavior: 'smooth' })

/** "Peña El Bombo" → "PENA-EL-BOMBO" */
const codigoDe = (nombre: string) =>
  nombre.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30)

/** Alta con lo imprescindible: el resto de los datos los completa el administrador desde su local. */
export function NuevoLocal() {
  const navigate = useNavigate()
  const crear = useCrearLocal()
  const [nombre, setNombre] = useState('')
  const [codigo, setCodigo] = useState<string>()
  const [ciudad, setCiudad] = useState('')
  const [adminNombre, setAdminNombre] = useState('')
  const [adminEmail, setAdminEmail] = useState('')
  const codigoFinal = codigo ?? codigoDe(nombre)
  const conAdmin = Boolean(adminNombre.trim() || adminEmail.trim())
  const adminCompleto = Boolean(adminNombre.trim() && adminEmail.includes('@'))

  async function enviar(e: FormEvent) {
    e.preventDefault()
    try {
      const { local, mensaje } = await crear.mutateAsync({
        nombre: nombre.trim(),
        codigo: codigoFinal,
        ciudad: ciudad.trim() || undefined,
        administrador: conAdmin ? { nombre: adminNombre.trim(), email: adminEmail.trim() } : undefined,
      })
      const fallo = mensaje.includes('no se ha podido')
      navigate(`/plataforma/locales/${local.id}`, {
        replace: true,
        state: { aviso: { ok: !fallo, texto: fallo ? mensaje : conAdmin ? `Local creado. Invitación enviada a ${adminEmail.trim()}.` : 'Local creado.' } },
      })
    } catch {
      arriba()
    }
  }

  return (
    <>
      <Cabecera titulo="Nuevo local" volver />
      <form onSubmit={enviar} noValidate className="mx-auto max-w-lg space-y-6 px-5 pb-40">
        {crear.error && <Aviso>{crear.error.message}</Aviso>}
        <Seccion titulo="El local">
          <div className="space-y-4">
            <Campo etiqueta="Nombre" name="nombre" autoComplete="off" maxLength={255} value={nombre} onChange={(e) => setNombre(e.target.value)} />
            <Campo etiqueta="Código" name="codigo" autoComplete="off" autoCapitalize="characters" maxLength={50}
              ayuda="Identifica al local por dentro. No se puede cambiar después." value={codigoFinal}
              onChange={(e) => setCodigo(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))} />
            <Campo etiqueta="Localidad (opcional)" name="ciudad" autoComplete="off" value={ciudad} onChange={(e) => setCiudad(e.target.value)} />
          </div>
        </Seccion>
        <Seccion titulo="Quién lo administra">
          <div className="space-y-4">
            <p className="px-1 text-[14px] leading-snug text-tinta-600">
              Recibirá un email para entrar y dará de alta a los socios. Puedes dejarlo vacío e invitarlo más tarde.
            </p>
            <Campo etiqueta="Nombre" name="adminNombre" autoComplete="off" value={adminNombre} onChange={(e) => setAdminNombre(e.target.value)} />
            <Campo etiqueta="Email" name="adminEmail" type="email" inputMode="email" autoComplete="off" autoCapitalize="none"
              value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} />
          </div>
        </Seccion>
        <BarraAccion>
          <Boton type="submit" bloque cargando={crear.isPending} disabled={!nombre.trim() || !codigoFinal || (conAdmin && !adminCompleto)}>
            Crear local
          </Boton>
        </BarraAccion>
      </form>
    </>
  )
}

export function EditarLocal() {
  const consulta = useLocal(Number(useParams().id))
  if (!consulta.data) return <><Cabecera titulo="Datos del local" volver /><SinDatos consulta={consulta} /></>
  return <Formulario local={consulta.data} />
}

const CAMPOS = ['nombre', 'descripcion', 'direccion', 'codigoPostal', 'ciudad', 'provincia', 'telefono', 'email', 'website',
  'imagenUrl', 'zonaHoraria', 'idiomaPorDefecto', 'moneda'] as const
type Valores = Record<(typeof CAMPOS)[number], string>

function Formulario({ local }: { local: Local }) {
  const navigate = useNavigate()
  const guardar = useEditarLocal(local.id!)
  const [v, setV] = useState(() => Object.fromEntries(CAMPOS.map((k) => [k, local[k] ?? ''])) as Valores)
  const campo = (k: keyof Valores) => ({
    name: k,
    value: v[k],
    autoComplete: 'off',
    onChange: (e: { target: { value: string } }) => setV((a) => ({ ...a, [k]: e.target.value })),
  })

  async function enviar(e: FormEvent) {
    e.preventDefault()
    try {
      // Se manda todo: lo que falte se borraría. Un campo vacío se quita.
      const datos = Object.fromEntries(CAMPOS.map((k) => [k, v[k].trim() || undefined]))
      await guardar.mutateAsync({ ...datos, nombre: v.nombre.trim() })
      navigate(-1)
    } catch {
      arriba()
    }
  }

  return (
    <>
      <Cabecera titulo="Datos del local" volver />
      <form onSubmit={enviar} noValidate className="mx-auto max-w-lg space-y-6 px-5 pb-40">
        {guardar.error && <Aviso>{guardar.error.message}</Aviso>}
        <Seccion titulo="Nombre">
          <div className="space-y-4">
            <Campo etiqueta="Nombre" maxLength={255} {...campo('nombre')} />
            <AreaTexto etiqueta="Descripción" valor={v.descripcion} alCambiar={(x) => setV((a) => ({ ...a, descripcion: x }))} />
          </div>
        </Seccion>
        <Seccion titulo="Dirección">
          <div className="space-y-4">
            <Campo etiqueta="Dirección" {...campo('direccion')} />
            <div className="grid grid-cols-[7rem_1fr] gap-3">
              <Campo etiqueta="C.P." inputMode="numeric" maxLength={10} {...campo('codigoPostal')} />
              <Campo etiqueta="Localidad" {...campo('ciudad')} />
            </div>
            <Campo etiqueta="Provincia" {...campo('provincia')} />
          </div>
        </Seccion>
        <Seccion titulo="Contacto">
          <div className="space-y-4">
            <Campo etiqueta="Teléfono" type="tel" inputMode="tel" maxLength={20} {...campo('telefono')} />
            <Campo etiqueta="Email" type="email" inputMode="email" {...campo('email')} />
            <Campo etiqueta="Web o redes" inputMode="url" placeholder="https://" {...campo('website')} />
          </div>
        </Seccion>
        <Seccion titulo="Zona y moneda">
          <div className="space-y-4">
            <Campo etiqueta="Zona horaria" autoCapitalize="none" placeholder="Europe/Madrid" {...campo('zonaHoraria')} />
            <div className="grid grid-cols-2 gap-3">
              <Campo etiqueta="Idioma" autoCapitalize="none" maxLength={10} placeholder="es" {...campo('idiomaPorDefecto')} />
              <Campo etiqueta="Moneda" autoCapitalize="characters" maxLength={3} placeholder="EUR" {...campo('moneda')} />
            </div>
          </div>
        </Seccion>
        <BarraAccion>
          <Boton type="submit" bloque cargando={guardar.isPending} disabled={!v.nombre.trim()}>Guardar</Boton>
        </BarraAccion>
      </form>
    </>
  )
}
