import { PorAprobar } from './reservas/PorAprobar'
import { Link } from 'react-router'
import { ArrowUpRight } from 'lucide-react'
import { useAuth } from '../auth/AuthProvider'
import { BotonTema } from '../componentes/BotonTema'
import { InvitacionPush } from '../componentes/InvitacionPush'
import { Logo, Patron } from '../componentes/marca'
import { MODULOS, type Modulo } from '../app/modulos'
import { P } from '../auth/permisos'
import { TarjetaNoticia } from './tablon/Tablon'
import { useUltimoAviso } from './tablon/api'

function saludo(hora = new Date().getHours()) {
  if (hora >= 6 && hora < 14) return 'Buenos días'
  if (hora >= 14 && hora < 21) return 'Buenas tardes'
  return 'Buenas noches'
}

const FECHA = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })

export function Inicio() {
  const { yo, tiene } = useAuth()
  const disponibles = MODULOS.filter((m) => tiene(...m.permisos))
  const socio = disponibles.filter((m) => !m.administracion)
  const admin = disponibles.filter((m) => m.administracion)
  const nombre = (yo?.nombre ?? yo?.email ?? '').split(/[\s@]/)[0]
  const { data: aviso } = useUltimoAviso(tiene(P.NOTICIAS_LISTAR))

  return (
    <>
      <header className="relative isolate overflow-hidden rounded-b-[2rem] bg-tinta-900 px-5 pt-[calc(env(safe-area-inset-top)+1rem)] pb-8 text-papel-100">
        <Patron className="text-azafran-300 opacity-[0.08]" />
        <div aria-hidden className="absolute -top-20 -right-16 -z-10 size-64 rounded-full bg-azafran-500/20 blur-3xl" />
        <div className="mx-auto flex max-w-lg items-center justify-between">
          <div className="flex items-center gap-2">
            <BotonTema />
            <Logo className="w-20 text-papel-100" />
          </div>
          {yo?.local_nombre && (
            <span className="rounded-full bg-papel-100/10 px-3 py-1 text-[12px] font-semibold text-azafran-200 ring-1 ring-papel-100/15">
              {yo.local_nombre}
            </span>
          )}
        </div>
        <div className="mx-auto mt-8 max-w-lg animate-entrar">
          <p className="text-[13px] font-semibold tracking-[0.14em] text-azafran-300/90 uppercase first-letter:uppercase">
            {FECHA.format(new Date())}
          </p>
          <h1 className="mt-1 text-[34px] leading-[1.1] font-semibold">
            {saludo()},
            <br />
            <span className="text-azafran-300 italic">{nombre}</span>
          </h1>
        </div>
      </header>

      <main className="mx-auto max-w-lg px-5 pt-6 pb-8">
        <div className="mb-6 empty:hidden"><PorAprobar /></div>
        <div className="mb-6 empty:hidden"><InvitacionPush /></div>
        {aviso && (
          <section className="mb-6 animate-entrar">
            <h2 className="mb-2 px-1 font-sans text-[12px] font-bold tracking-[0.14em] text-tinta-500 uppercase">En el tablón</h2>
            <TarjetaNoticia noticia={aviso} compacta />
          </section>
        )}
        {socio.length > 0 && <Rejilla modulos={socio} destacarPrimero />}

        {admin.length > 0 && (
          <section className="mt-8">
            <h2 className="mb-3 px-1 font-sans text-[12px] font-bold tracking-[0.14em] text-tinta-500 uppercase">
              Administración
            </h2>
            <Rejilla modulos={admin} />
          </section>
        )}

        {disponibles.length === 0 && (
          <p className="mt-10 text-center text-tinta-500">
            Tu cuenta aún no tiene acceso a ninguna sección. Habla con la junta del local.
          </p>
        )}
      </main>
    </>
  )
}

function Rejilla({ modulos, destacarPrimero }: { modulos: Modulo[]; destacarPrimero?: boolean }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      {modulos.map((m, i) => {
        const destacado = destacarPrimero && i === 0
        // Si queda una tarjeta suelta al final, ocupa la fila entera en horizontal
        const normales = modulos.length - (destacarPrimero ? 1 : 0)
        const suelta = !destacado && i === modulos.length - 1 && normales % 2 === 1
        const Icono = m.icono
        return (
          <Link
            key={m.ruta}
            to={m.ruta}
            style={{ animationDelay: `${i * 40}ms` }}
            className={`relative isolate flex animate-entrar flex-col overflow-hidden rounded-3xl p-4 shadow-tarjeta
              transition-transform active:scale-[0.98]
              ${destacado ? 'col-span-2 min-h-36 bg-azafran-400 text-tinta-900' : 'bg-papel-50'}
              ${suelta ? 'col-span-2 flex-row items-center gap-4' : ''} ${!destacado && !suelta ? 'min-h-32' : ''}`}
          >
            {destacado && <Patron className="text-tinta-900 opacity-[0.07]" tamano={44} />}
            <span
              className={`grid size-11 place-items-center rounded-2xl
                ${destacado ? 'bg-tinta-900 text-azafran-300' : 'bg-papel-200 text-tinta-800'}`}
            >
              <Icono className="size-[22px]" aria-hidden />
            </span>
            <ArrowUpRight className={`absolute top-4 right-4 size-5 ${destacado ? 'text-tinta-900/60' : 'text-tinta-300'}`} aria-hidden />
            <span className={suelta ? 'pr-6' : 'mt-auto pt-3'}>
              <span className={`block font-display font-semibold ${destacado ? 'text-[24px]' : 'text-[19px]'}`}>
                {m.titulo}
              </span>
              <span className={`mt-0.5 block text-[13px] leading-snug ${destacado ? 'text-tinta-800' : 'text-tinta-500'}`}>
                {m.resumen}
              </span>
            </span>
          </Link>
        )
      })}
    </div>
  )
}
