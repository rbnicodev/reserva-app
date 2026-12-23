import { useState, type FormEvent } from 'react'
import { useLocation, useParams } from 'react-router'
import { ListChecks, Mail, Pencil, Power, UserRoundPlus } from 'lucide-react'
import { Cabecera } from '../../componentes/Cabecera'
import { Hoja } from '../../componentes/Hoja'
import { Aviso, Boton, Campo, FilaEnlace, Tarjeta } from '../../componentes/ui'
import { Etiqueta, Seccion } from '../pagos/comun'
import { useActivarLocal, useLocal, useAdministradores, useNombrarAdministrador, useResumen } from './api'
import { plural, SinDatos, tamano } from './comun'

export function FichaLocal() {
  const id = Number(useParams().id)
  const consulta = useLocal(id)
  const resumen = useResumen()
  const local = consulta.data
  const uso = resumen.data?.locales?.find((l) => l.localId === id)
  const recien = (useLocation().state as { aviso?: { ok: boolean; texto: string } } | null)?.aviso
  const [confirmar, setConfirmar] = useState(false)
  const activar = useActivarLocal(id)

  if (!local) return <><Cabecera titulo="Local" volver /><SinDatos consulta={consulta} /></>
  const cambiar = (activo: boolean) => activar.mutate(activo, { onSuccess: () => setConfirmar(false) })

  return (
    <>
      <Cabecera titulo={local.nombre ?? 'Local'} volver />
      <main className="mx-auto max-w-lg space-y-6 px-5 pb-8">
        {recien && <Aviso tipo={recien.ok ? 'exito' : 'error'}>{recien.texto}</Aviso>}
        <p className="px-1 text-[14px] text-tinta-500">
          Código <b className="text-tinta-900">{local.codigo}</b>
          {local.ciudad && ` · ${local.ciudad}`}
          {uso && ` · ${plural(uso.socios ?? 0, 'socio', 'socios')} · ${tamano(uso.bytesAdjuntos)}`}
        </p>

        {!local.activo && (
          <div className="space-y-3">
            <Aviso>Está desactivado: sus socios no pueden entrar y no se le cargan cuotas ni se envían avisos.</Aviso>
            {activar.error && <Aviso>{activar.error.message}</Aviso>}
            <Boton bloque cargando={activar.isPending} icono={<Power className="size-5" aria-hidden />} onClick={() => cambiar(true)}>
              Reactivar
            </Boton>
          </div>
        )}

        <Administrador id={id} activo={!!local.activo} />

        <Tarjeta className="divide-y divide-tinta-900/6 overflow-hidden">
          <FilaEnlace a={`/plataforma/locales/${id}/editar`} icono={<Pencil className="size-5" aria-hidden />} titulo="Datos del local"
            detalle="Nombre, dirección, contacto" />
          <FilaEnlace a={`/plataforma/locales/${id}/normas`} icono={<ListChecks className="size-5" aria-hidden />} titulo="Normas"
            detalle="Aforo, plazos y avisos de este local" />
        </Tarjeta>

        {local.activo && (
          <Boton variante="secundario" bloque className="!text-alhena-600" icono={<Power className="size-5" aria-hidden />}
            onClick={() => setConfirmar(true)}>
            Desactivar el local
          </Boton>
        )}
      </main>

      <Hoja abierta={confirmar} alCerrar={() => setConfirmar(false)} titulo={`¿Desactivar ${local.nombre}?`}>
        <div className="space-y-4">
          <p className="text-[15px] leading-relaxed text-tinta-600">
            Sus socios no podrán entrar (quien esté dentro, como mucho una hora más) y no se le cargarán cuotas ni se
            enviarán avisos. No se borra nada: puedes reactivarlo cuando quieras.
          </p>
          {activar.error && <Aviso>{activar.error.message}</Aviso>}
          <Boton variante="peligro" bloque cargando={activar.isPending} onClick={() => cambiar(false)}>Desactivar</Boton>
        </div>
      </Hoja>
    </>
  )
}

/**
 * Quién administra el local, para poder contactar: solo nombre y email. El god solo nombra administrador mientras no
 * haya ninguno con acceso; después, los nombra el propio local.
 */
function Administrador({ id, activo }: { id: number; activo: boolean }) {
  const [abierta, setAbierta] = useState(false)
  const [nombre, setNombre] = useState('')
  const [email, setEmail] = useState('')
  const [enviadoA, setEnviadoA] = useState<string>()
  const nombrar = useNombrarAdministrador(id)
  const { data, error } = useAdministradores(id)

  if (error) return <Seccion titulo="Administrador"><Aviso>{error.message}</Aviso></Seccion>
  if (!data) return null
  const { estado } = data
  const personas = data.administradores ?? []
  const lista = personas.length > 0 && (
    <Tarjeta className="divide-y divide-tinta-900/6 overflow-hidden">
      {personas.map((p) => (
        <a key={p.email} href={`mailto:${p.email}`} className="flex min-h-16 items-center gap-3.5 px-4 py-3 active:bg-tinta-900/4">
          <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${p.conAcceso ? 'bg-oliva-50 text-oliva-600' : 'bg-azafran-200 text-azafran-700'}`}>
            <Mail className="size-5" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">{p.nombre ?? 'Sin nombre'}</span>
            <span className="block truncate text-[13px] text-tinta-500">{p.email}</span>
          </span>
          {!p.conAcceso && <Etiqueta tono="bg-azafran-200 text-azafran-700">Invitado</Etiqueta>}
        </a>
      ))}
    </Tarjeta>
  )

  if (estado === 'ACTIVO' || !activo) {
    return lista && (
      <Seccion titulo={personas.length > 1 ? 'Administradores' : 'Administrador'}>
        {lista}
        {activo && <p className="px-1 pt-2 text-[13px] text-tinta-500">Los demás los nombra el propio local.</p>}
      </Seccion>
    )
  }

  const pendiente = estado === 'PENDIENTE'
  function enviar(e: FormEvent) {
    e.preventDefault()
    const datos = { nombre: nombre.trim(), email: email.trim() }
    nombrar.mutate(datos, { onSuccess: () => { setEnviadoA(datos.email); setAbierta(false) } })
  }

  return (
    <Seccion titulo="Administrador">
      {lista && <div className="mb-3">{lista}</div>}
      <Tarjeta className="space-y-4 p-5">
        {enviadoA && <Aviso tipo="exito">Invitación enviada a {enviadoA}.</Aviso>}
        <p className="text-[14px] leading-snug text-tinta-600">
          {pendiente
            ? 'Todavía no ha entrado. Puedes repetirle el email o invitar a otra persona: la invitación anterior dejará de valer.'
            : 'Nadie administra este local. Invita a alguien: recibirá un email para poner su contraseña y dar de alta a los demás.'}
        </p>
        <Boton bloque variante={pendiente ? 'secundario' : 'primario'} icono={<UserRoundPlus className="size-5" aria-hidden />}
          onClick={() => { nombrar.reset(); setAbierta(true) }}>
          {pendiente ? 'Volver a invitar' : 'Invitar administrador'}
        </Boton>
      </Tarjeta>
      <Hoja abierta={abierta} alCerrar={() => setAbierta(false)} titulo="Invitar administrador">
        <form onSubmit={enviar} noValidate className="space-y-4">
          {nombrar.error && <Aviso>{nombrar.error.message}</Aviso>}
          <Campo etiqueta="Nombre" name="adminNombre" autoComplete="off" value={nombre} onChange={(e) => setNombre(e.target.value)} />
          <Campo etiqueta="Email" name="adminEmail" type="email" inputMode="email" autoComplete="off" autoCapitalize="none"
            ayuda="Le llega un enlace para entrar." value={email} onChange={(e) => setEmail(e.target.value)} />
          <Boton type="submit" bloque cargando={nombrar.isPending} disabled={!nombre.trim() || !email.includes('@')}>Enviar invitación</Boton>
        </form>
      </Hoja>
    </Seccion>
  )
}
