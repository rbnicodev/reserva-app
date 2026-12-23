import { Cabecera } from '../../componentes/Cabecera'
import { Boton, Tarjeta } from '../../componentes/ui'
import { haceCuanto } from '../../lib/fechas'
import { tituloAjuste } from './AjustesPlataforma'
import { tituloNorma } from './NormasLocales'
import { useRegistro, type Cambio } from './api'
import { SinDatos } from './comun'

/** Qué se hizo, en cristiano, a partir de la ruta del endpoint. */
function describir(c: Cambio): string {
  const ruta = c.ruta ?? ''
  const clave = decodeURIComponent(ruta.split('/').pop() ?? '')
  if (ruta.endsWith('/correo-prueba')) return 'Correo de prueba enviado'
  if (ruta === '/api/plataforma/aviso') return c.accion === 'DELETE' ? 'Mensaje para todos quitado' : 'Mensaje para todos'
  if (ruta.endsWith('/reactivar')) return 'Local reactivado'
  if (ruta.endsWith('/administrador')) return 'Administrador invitado'
  if (/\/api\/locales\/?$/.test(ruta)) return 'Local creado'
  if (ruta.startsWith('/api/locales/')) return c.accion === 'DELETE' ? 'Local desactivado' : 'Datos del local cambiados'
  if (ruta.startsWith('/api/plataforma/ajustes/')) return `Ajuste: ${tituloAjuste(clave) ?? tituloNorma(clave) ?? clave}`
  if (ruta.startsWith('/api/plataforma/parametros/')) return `Norma común: ${tituloAjuste(clave) ?? tituloNorma(clave) ?? clave}`
  if (ruta.startsWith('/api/parametros')) return `Norma del local: ${tituloAjuste(clave) ?? tituloNorma(clave) ?? clave}`
  return `${c.accion} ${ruta}`
}

const corto = (v?: string) =>
  v?.startsWith('true') ? 'Sí' : v?.startsWith('false') ? 'No' : (v ? (v.length > 80 ? `${v.slice(0, 80)}…` : v) : 'vacío')

export function Registro() {
  const consulta = useRegistro()
  const { data: cambios } = consulta

  return (
    <>
      <Cabecera titulo="Registro de cambios" volver />
      {!cambios ? <SinDatos consulta={consulta} /> : cambios.length === 0 ? (
        <p className="px-5 py-10 text-center text-tinta-500">Todavía no hay ningún cambio.</p>
      ) : (
        <main className="mx-auto max-w-lg space-y-4 px-5 pb-8">
          <Tarjeta>
            <ul className="divide-y divide-tinta-900/6">
              {cambios.map((c) => (
                <li key={c.id} className="px-4 py-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-[15px] leading-snug font-semibold">{describir(c)}</p>
                    <span className="shrink-0 text-[13px] text-tinta-500">{c.fecha && haceCuanto(c.fecha)}</span>
                  </div>
                  {c.localNombre && <p className="text-[13px] text-tinta-500">{c.localNombre}</p>}
                  {(c.antes != null || c.despues != null) && (
                    <p className="mt-0.5 text-[13px] break-words text-tinta-600">
                      {c.antes != null && <>{corto(c.antes)} → </>}<b>{corto(c.despues)}</b>
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </Tarjeta>
          {consulta.hasNextPage && (
            <Boton variante="secundario" bloque cargando={consulta.isFetchingNextPage} onClick={() => void consulta.fetchNextPage()}>
              Ver más
            </Boton>
          )}
        </main>
      )}
    </>
  )
}
