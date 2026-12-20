import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { Lock } from 'lucide-react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, ErrorApi, pedir, type Esquemas } from '../api/cliente'
import { Cabecera } from '../componentes/Cabecera'
import { Aviso, Boton, Campo, Cargando } from '../componentes/ui'
import { BarraAccion, Seccion } from './pagos/comun'

type Ficha = Esquemas['UsuarioResponseDto']
type Clave = 'nombre' | 'telefono' | 'dni' | 'fechaNacimiento' | 'direccion' | 'codigoPostal' | 'localidad' | 'provincia'
type Valores = Record<Clave, string>

const CLAVES: Clave[] = ['nombre', 'telefono', 'dni', 'fechaNacimiento', 'direccion', 'codigoPostal', 'localidad', 'provincia']

const CAMPO_DEL_ERROR: Record<string, Clave> = {
  DNI_INVALIDO: 'dni',
  DNI_DUPLICADO: 'dni',
  FECHA_INVALIDA: 'fechaNacimiento',
}

/** El propio socio revisa y corrige sus datos. Email, nº de socio y perfil solo los cambia la junta. */
export function MisDatos() {
  const { data, isLoading, isError } = useQuery({
    queryKey: ['yo', 'datos'],
    queryFn: () => pedir(api.GET('/api/users/me')),
  })
  if (isError) {
    return <><Cabecera titulo="Mis datos" volver /><main className="mx-auto max-w-lg px-5"><Aviso>No se han podido cargar tus datos.</Aviso></main></>
  }
  if (isLoading || !data) return <><Cabecera titulo="Mis datos" volver /><Cargando /></>
  return <Formulario ficha={data} />
}

function Formulario({ ficha }: { ficha: Ficha }) {
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [v, setV] = useState<Valores>(() => {
    const r = {} as Valores
    for (const k of CLAVES) r[k] = ficha[k] == null ? '' : String(ficha[k])
    return r
  })
  const [error, setError] = useState<{ campo?: Clave; texto: string }>()

  const guardar = useMutation({
    mutationFn: (datos: Esquemas['MisDatosDto']) => pedir(api.PUT('/api/users/me', { body: datos })),
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['yo'] }), qc.invalidateQueries({ queryKey: ['socios'] })]),
  })

  const cambiar = (k: Clave) => (e: { target: { value: string } }) => {
    setV((a) => ({ ...a, [k]: e.target.value }))
    if (error?.campo === k) setError(undefined)
  }
  const errorDe = (k: Clave) => (error?.campo === k ? error.texto : undefined)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setError(undefined)
    try {
      await guardar.mutateAsync({ ...v, fechaNacimiento: v.fechaNacimiento || undefined })
      navigate('/cuenta', { replace: true, state: { datosGuardados: true } })
    } catch (err) {
      const campo = err instanceof ErrorApi ? CAMPO_DEL_ERROR[err.codigo] : undefined
      setError({ campo, texto: err instanceof ErrorApi ? err.message : 'No se han podido guardar.' })
      const el = campo ? document.getElementById(campo) : null
      if (el) {
        el.scrollIntoView({ block: 'center', behavior: 'smooth' })
        el.focus({ preventScroll: true })
      } else window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  return (
    <>
      <Cabecera titulo="Mis datos" volver />
      <form onSubmit={enviar} className="mx-auto max-w-lg space-y-6 px-5 pb-40" noValidate>
        {error && !error.campo && <Aviso>{error.texto}</Aviso>}

        <Seccion titulo="Socio">
          <div className="space-y-4">
            <Campo etiqueta="Nombre y apellidos" name="nombre" autoComplete="name" value={v.nombre} onChange={cambiar('nombre')} required />
            <dl className="divide-y divide-tinta-900/8 rounded-2xl bg-papel-200/60 px-4">
              <div className="flex items-center gap-3 py-3">
                <dt className="text-[13px] font-semibold text-tinta-700">Email</dt>
                <dd className="flex min-w-0 flex-1 items-center justify-end gap-1.5 text-tinta-600">
                  <span className="truncate">{ficha.email}</span>
                  <Lock className="size-3.5 shrink-0 text-tinta-400" aria-label="No editable" />
                </dd>
              </div>
              {ficha.numeroSocio != null && (
                <div className="flex items-center gap-3 py-3">
                  <dt className="text-[13px] font-semibold text-tinta-700">Nº de socio</dt>
                  <dd className="flex-1 text-right text-tinta-600">
                    {ficha.numeroSocio}{ficha.perfilNombre && <> · {ficha.perfilNombre}</>}
                  </dd>
                </div>
              )}
            </dl>
            <p className="-mt-2 px-1 text-[13px] text-tinta-500">El email y el nº de socio solo los cambia la junta.</p>
          </div>
        </Seccion>

        <Seccion titulo="Datos personales">
          <div className="space-y-4">
            <Campo etiqueta="Teléfono" name="telefono" type="tel" inputMode="tel" autoComplete="tel" value={v.telefono} onChange={cambiar('telefono')} />
            <div className="grid grid-cols-2 gap-3">
              <Campo etiqueta="DNI / NIE" name="dni" autoComplete="off" autoCapitalize="characters" value={v.dni}
                onChange={cambiar('dni')} error={errorDe('dni')} />
              <Campo etiqueta="Nacimiento" name="fechaNacimiento" type="date" autoComplete="bday" value={v.fechaNacimiento}
                onChange={cambiar('fechaNacimiento')} error={errorDe('fechaNacimiento')} />
            </div>
            <Campo etiqueta="Dirección" name="direccion" autoComplete="street-address" placeholder="Calle, número, piso" value={v.direccion} onChange={cambiar('direccion')} />
            <div className="grid grid-cols-[7rem_1fr] gap-3">
              <Campo etiqueta="C.P." name="codigoPostal" inputMode="numeric" autoComplete="postal-code" value={v.codigoPostal} onChange={cambiar('codigoPostal')} />
              <Campo etiqueta="Localidad" name="localidad" autoComplete="address-level2" value={v.localidad} onChange={cambiar('localidad')} />
            </div>
            <Campo etiqueta="Provincia" name="provincia" autoComplete="address-level1" value={v.provincia} onChange={cambiar('provincia')} />
            <p className="px-1 text-[13px] text-tinta-500">
              Son los datos del libro de socios que pide el registro de asociaciones. Solo los ve la junta.
            </p>
          </div>
        </Seccion>

        <BarraAccion>
          <Boton type="submit" bloque cargando={guardar.isPending} disabled={!v.nombre.trim()}>
            Guardar cambios
          </Boton>
        </BarraAccion>
      </form>
    </>
  )
}
