import { useState, type ReactNode } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router'
import { Lock, LockOpen, Mail, MessageCircle, Pencil, Phone, Send, UserCheck, UserMinus, Wallet } from 'lucide-react'
import { useAuth } from '../../auth/AuthProvider'
import { P } from '../../auth/permisos'
import { ErrorApi } from '../../api/cliente'
import { Cabecera } from '../../componentes/Cabecera'
import { Hoja } from '../../componentes/Hoja'
import { Aviso, Boton, Cargando, FilaEnlace, Tarjeta } from '../../componentes/ui'
import { haceCuanto } from '../../lib/fechas'
import { Etiqueta, Seccion } from '../pagos/comun'
import { useActualizarSocio, useDarDeBaja, useFichaSocio, useReenviarEnlace, type Socio } from './api'
import { Avatar } from './comun'

const fmtFecha = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })
export const fechaLegible = (dia?: string) => (dia ? fmtFecha.format(new Date(`${dia}T12:00:00`)) : undefined)

function edad(dia: string): number {
  const n = new Date(`${dia}T12:00:00`)
  const h = new Date()
  return h.getFullYear() - n.getFullYear() - (h < new Date(h.getFullYear(), n.getMonth(), n.getDate()) ? 1 : 0)
}

/** Ficha del socio para la junta: contacto, datos del libro de socios, acceso a la app y baja. */
export function FichaSocio() {
  const id = Number(useParams().id)
  const { tiene, yo } = useAuth()
  const creado = Boolean((useLocation().state as { creado?: boolean } | null)?.creado)
  const { data: s, isLoading, isError } = useFichaSocio(id)

  if (!tiene(P.ADMIN_USUARIOS)) return <Navigate to="/" replace />
  if (isLoading) return <><Cabecera titulo="Socio" volver /><Cargando /></>
  if (isError || !s) return <><Cabecera titulo="Socio" volver /><main className="px-5"><Aviso>No se ha encontrado el socio.</Aviso></main></>

  const yoMismo = s.id === yo?.usuario_id
  const telefono = s.telefono?.replace(/[^\d+]/g, '')
  const whatsapp = telefono && (telefono.startsWith('+') ? telefono.slice(1) : telefono.length === 9 ? `34${telefono}` : telefono)
  const domicilio = [s.direccion, [s.codigoPostal, s.localidad].filter(Boolean).join(' '), s.provincia].filter(Boolean).join(', ')

  return (
    <>
      <Cabecera titulo="" volver accion={tiene(P.USUARIOS_EDITAR) && (
        <Link to={`/usuarios/${id}/editar`} className="mb-1 flex h-10 items-center gap-1.5 rounded-full bg-papel-50 pr-4 pl-3 text-[14px] font-semibold ring-1 ring-tinta-900/12 active:bg-papel-200">
          <Pencil className="size-4" aria-hidden /> Editar
        </Link>
      )} />
      <main className="mx-auto max-w-lg space-y-5 px-5 pb-8">
        {creado && <Aviso tipo="exito">Socio dado de alta. Le hemos enviado un email para que ponga su contraseña.</Aviso>}

        <div className="flex items-center gap-4 px-1">
          <Avatar nombre={s.nombre} numero={s.numeroSocio} grande />
          <div className="min-w-0">
            <h2 className="font-display text-[26px] leading-tight font-semibold">{s.nombre}</h2>
            <p className="text-[14px] text-tinta-500">{s.perfilNombre ?? 'Sin perfil'}{s.numeroSocio ? ` · Socio nº ${s.numeroSocio}` : ''}</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {s.activo === false && <Etiqueta>De baja</Etiqueta>}
              {(s.bloqueado || s.bloqueadoHasta) && <Etiqueta tono="bg-alhena-50 text-alhena-600">Acceso bloqueado</Etiqueta>}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <Contacto href={telefono ? `tel:${telefono}` : undefined} icono={<Phone className="size-5" />} texto="Llamar" />
          <Contacto href={whatsapp ? `https://wa.me/${whatsapp}` : undefined} icono={<MessageCircle className="size-5" />} texto="WhatsApp" />
          <Contacto href={s.email ? `mailto:${s.email}` : undefined} icono={<Mail className="size-5" />} texto="Email" />
        </div>

        {s.activo !== false && <Acceso s={s} yoMismo={yoMismo} />}

        <Seccion titulo="Libro de socios">
          <Tarjeta className="divide-y divide-tinta-900/6 overflow-hidden">
            <Dato etiqueta="Email" valor={s.email} />
            <Dato etiqueta="Teléfono" valor={s.telefono} />
            <Dato etiqueta="DNI / NIE" valor={s.dni} />
            <Dato etiqueta="Nacimiento" valor={s.fechaNacimiento && `${fechaLegible(s.fechaNacimiento)} (${edad(s.fechaNacimiento)} años)`} />
            <Dato etiqueta="Domicilio" valor={domicilio || undefined} />
            <Dato etiqueta="Alta" valor={fechaLegible(s.fechaAlta)} />
            {s.fechaBaja && <Dato etiqueta="Baja" valor={fechaLegible(s.fechaBaja)} />}
          </Tarjeta>
        </Seccion>

        {tiene(P.PAGOS_LISTAR) && (
          <Tarjeta className="overflow-hidden">
            <FilaEnlace a={`/pagos/socios/${id}`} icono={<Wallet className="size-5" />} titulo="Cuenta en tesorería" detalle="Saldo, cuotas y movimientos" />
          </Tarjeta>
        )}

        {!yoMismo && <BajaOReadmision s={s} />}
      </main>
    </>
  )
}

function Contacto({ href, icono, texto }: { href?: string; icono: ReactNode; texto: string }) {
  const clase = 'flex flex-col items-center gap-1 rounded-2xl py-3 text-[13px] font-semibold'
  if (!href) return <span className={`${clase} bg-papel-200/40 text-tinta-400`} aria-disabled>{icono}{texto}</span>
  return (
    <a href={href} target={href.startsWith('http') ? '_blank' : undefined} rel="noreferrer"
      className={`${clase} bg-papel-50 shadow-tarjeta active:bg-papel-200`}>
      {icono}{texto}
    </a>
  )
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor?: string }) {
  return (
    <div className="flex min-h-13 items-baseline gap-4 px-4 py-3">
      <span className="w-24 shrink-0 text-[13px] font-semibold text-tinta-500">{etiqueta}</span>
      <span className={`min-w-0 flex-1 break-words ${valor ? '' : 'text-tinta-400'}`}>{valor ?? '—'}</span>
    </div>
  )
}

/** Si ya entra en la app, cuándo lo hizo por última vez; si no, reenviar el email de acceso. Bloquear o desbloquear. */
function Acceso({ s, yoMismo }: { s: Socio; yoMismo: boolean }) {
  const { tiene } = useAuth()
  const reenviar = useReenviarEnlace()
  const actualizar = useActualizarSocio()
  const bloqueado = Boolean(s.bloqueado || s.bloqueadoHasta)
  const puede = tiene(P.USUARIOS_EDITAR) && !yoMismo

  return (
    <Seccion titulo="Acceso a la app">
      <Tarjeta className="space-y-3 p-4">
        <p className="text-[15px]">
          {s.accesoPendiente
            ? 'Aún no ha entrado: no ha puesto contraseña ni usado Google o Apple.'
            : s.ultimoAcceso ? `Entró por última vez ${haceCuanto(s.ultimoAcceso)}.` : 'Ya puede entrar en la app.'}
          {bloqueado && <span className="block text-alhena-600">
            {s.bloqueado ? 'Tiene el acceso bloqueado.' : 'Bloqueado un rato por fallar la contraseña.'}
          </span>}
        </p>
        {reenviar.isSuccess && <Aviso tipo="exito">Email enviado a {s.email}.</Aviso>}
        {reenviar.error && <Aviso>{(reenviar.error as ErrorApi).message}</Aviso>}
        {(tiene(P.USUARIOS_EDITAR) || tiene(P.USUARIOS_CREAR)) && !reenviar.isSuccess && s.accesoPendiente && (
          <Boton variante="secundario" bloque icono={<Send className="size-5" />} cargando={reenviar.isPending}
            onClick={() => reenviar.mutate(s.id!)}>
            Reenviar email de acceso
          </Boton>
        )}
        {puede && (
          <Boton variante="fantasma" bloque cargando={actualizar.isPending}
            icono={bloqueado ? <LockOpen className="size-5" /> : <Lock className="size-5" />}
            onClick={() => actualizar.mutate({ id: s.id!, datos: { bloqueado: !bloqueado } })}>
            {bloqueado ? 'Desbloquear acceso' : 'Bloquear acceso'}
          </Boton>
        )}
      </Tarjeta>
    </Seccion>
  )
}

function BajaOReadmision({ s }: { s: Socio }) {
  const { tiene } = useAuth()
  const [abierta, setAbierta] = useState(false)
  const baja = useDarDeBaja()
  const readmitir = useActualizarSocio()

  if (s.activo === false) {
    if (!tiene(P.USUARIOS_EDITAR)) return null
    return (
      <>
        {readmitir.error && <Aviso>{(readmitir.error as ErrorApi).message}</Aviso>}
        <Boton variante="secundario" bloque icono={<UserCheck className="size-5" />} cargando={readmitir.isPending}
          onClick={() => readmitir.mutate({ id: s.id!, datos: { activo: true } })}>
          Readmitir como socio
        </Boton>
      </>
    )
  }
  if (!tiene(P.USUARIOS_ELIMINAR)) return null
  return (
    <>
      <Boton variante="fantasma" bloque icono={<UserMinus className="size-5" />} className="!text-alhena-600" onClick={() => setAbierta(true)}>
        Dar de baja
      </Boton>
      <Hoja abierta={abierta} alCerrar={() => setAbierta(false)} titulo={`¿Dar de baja a ${s.nombre}?`}>
        <ul className="mb-5 list-disc space-y-1.5 pl-5 text-[15px] text-tinta-700">
          <li>Dejará de poder entrar en la app.</li>
          <li>No se le cargarán más cuotas.</li>
          <li>Se guarda la fecha de baja y todo su histórico. Si su cuenta tiene deuda, sigue pendiente.</li>
          <li>Se puede readmitir más adelante.</li>
        </ul>
        {baja.error && <div className="mb-3"><Aviso>{(baja.error as ErrorApi).message}</Aviso></div>}
        <Boton variante="peligro" bloque cargando={baja.isPending}
          onClick={() => baja.mutate(s.id!, { onSuccess: () => setAbierta(false) })}>
          Dar de baja
        </Boton>
      </Hoja>
    </>
  )
}
