import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { useAuth } from '../../auth/AuthProvider'
import { P } from '../../auth/permisos'
import { ErrorApi } from '../../api/cliente'
import { Cabecera } from '../../componentes/Cabecera'
import { Aviso, Boton, Campo, Cargando } from '../../componentes/ui'
import { AreaTexto, BarraAccion, Seccion } from '../pagos/comun'
import { useGuardarLocal, useMiLocal, type DatosAsociacion, type Local } from './api'

const CAMPOS = ['nombre', 'descripcion', 'direccion', 'codigoPostal', 'ciudad', 'provincia', 'telefono', 'email', 'website',
  'nif', 'numeroRegistro', 'fechaConstitucion'] as const
type Valores = Record<(typeof CAMPOS)[number], string>

const desde = (l: Local) => Object.fromEntries(CAMPOS.map((k) => [k, l[k] == null ? '' : String(l[k])])) as Valores

/** Datos de la asociación: los que piden el registro, el banco o la gestoría. */
export function Asociacion() {
  const { tiene } = useAuth()
  const { data, isLoading } = useMiLocal()
  if (!tiene(P.ADMIN_PARAMETROS)) return <Navigate to="/" replace />
  if (isLoading || !data) return <><Cabecera titulo="La asociación" volver /><Cargando /></>
  return <Formulario local={data} />
}

function Formulario({ local }: { local: Local }) {
  const navigate = useNavigate()
  const guardar = useGuardarLocal()
  const [v, setV] = useState<Valores>(() => desde(local))
  const campo = (k: keyof Valores) => ({
    name: k,
    value: v[k],
    autoComplete: 'off',
    onChange: (e: { target: { value: string } }) => setV((a) => ({ ...a, [k]: e.target.value })),
  })

  async function enviar(e: FormEvent) {
    e.preventDefault()
    try {
      await guardar.mutateAsync({ ...v, fechaConstitucion: v.fechaConstitucion || undefined } as DatosAsociacion)
      navigate(-1)
    } catch {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  return (
    <>
      <Cabecera titulo="La asociación" volver />
      <form onSubmit={enviar} noValidate className="mx-auto max-w-lg space-y-6 px-5 pb-40">
        {guardar.error && <Aviso>{(guardar.error as ErrorApi).message}</Aviso>}

        <Seccion titulo="Nombre">
          <div className="space-y-4">
            <Campo etiqueta="Nombre de la asociación" {...campo('nombre')} />
            <AreaTexto etiqueta="Descripción" valor={v.descripcion} placeholder="Fines de la asociación, en una frase"
              alCambiar={(x) => setV((a) => ({ ...a, descripcion: x }))} />
          </div>
        </Seccion>

        <Seccion titulo="Registro">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Campo etiqueta="NIF" placeholder="G12345678" autoCapitalize="characters" {...campo('nif')} />
              <Campo etiqueta="Constitución" type="date" {...campo('fechaConstitucion')} />
            </div>
            <Campo etiqueta="Nº de registro" placeholder="Nº de inscripción en el registro de asociaciones" {...campo('numeroRegistro')} />
          </div>
        </Seccion>

        <Seccion titulo="Domicilio social">
          <div className="space-y-4">
            <Campo etiqueta="Dirección" {...campo('direccion')} />
            <div className="grid grid-cols-[7rem_1fr] gap-3">
              <Campo etiqueta="C.P." inputMode="numeric" {...campo('codigoPostal')} />
              <Campo etiqueta="Localidad" {...campo('ciudad')} />
            </div>
            <Campo etiqueta="Provincia" {...campo('provincia')} />
          </div>
        </Seccion>

        <Seccion titulo="Contacto">
          <div className="space-y-4">
            <Campo etiqueta="Teléfono" type="tel" inputMode="tel" {...campo('telefono')} />
            <Campo etiqueta="Email" type="email" inputMode="email" {...campo('email')} />
            <Campo etiqueta="Web o redes" inputMode="url" placeholder="https://" {...campo('website')} />
          </div>
        </Seccion>

        <BarraAccion>
          <Boton type="submit" bloque cargando={guardar.isPending} disabled={!v.nombre.trim()}>Guardar</Boton>
        </BarraAccion>
      </form>
    </>
  )
}
