import { useState, type FormEvent } from 'react'
import { Megaphone, Trash2 } from 'lucide-react'
import { Cabecera } from '../../componentes/Cabecera'
import { Aviso, Boton, Campo, Tarjeta } from '../../componentes/ui'
import { aDia, fechaHoraCorta, hoy } from '../../lib/fechas'
import { AreaTexto, Etiqueta, Seccion } from '../pagos/comun'
import { useMensaje, usePublicarMensaje, useQuitarMensaje, type Mensaje } from './api'
import { SinDatos } from './comun'

const MAX_LETRAS = 500
const MAX_HORAS = 24 * 365
const HORAS_RAPIDAS = [2, 12, 24, 48]

/** Cómo está el mensaje, en una línea. */
export function resumenMensaje(m?: Mensaje): string {
  switch (m?.estado) {
    case 'PROGRAMADO': return `Saldrá el ${fechaHoraCorta(m.desde!)}`
    case 'VISIBLE': return m.hasta ? `Se ve hasta el ${fechaHoraCorta(m.hasta)}` : 'Se está viendo ahora'
    case 'CADUCADO': return `Dejó de verse el ${fechaHoraCorta(m.hasta!)}`
    case 'SIN_MENSAJE': return 'No hay ninguno'
    default: return 'Para avisar de algo a todos'
  }
}

/** Mensaje para todos los usuarios: se publica ya o a una hora, y puede caducar solo. */
export function MensajeParaTodos() {
  const consulta = useMensaje()
  const { data } = consulta
  return (
    <>
      <Cabecera titulo="Mensaje para todos" volver />
      {/* La clave rehace el formulario con lo guardado después de publicar o quitar */}
      {data ? <Formulario key={JSON.stringify(data)} mensaje={data} /> : <SinDatos consulta={consulta} />}
    </>
  )
}

function Formulario({ mensaje }: { mensaje: Mensaje }) {
  const publicar = usePublicarMensaje()
  const quitar = useQuitarMensaje()
  // Uno caducado ya no pinta nada: se deja el texto por si se quiere repetir, con las fechas en blanco
  const vigente = mensaje.estado === 'PROGRAMADO' || mensaje.estado === 'VISIBLE'
  const inicial = {
    texto: mensaje.texto ?? '',
    programar: mensaje.estado === 'PROGRAMADO',
    dia: mensaje.estado === 'PROGRAMADO' ? mensaje.desde!.slice(0, 10) : '',
    hora: mensaje.estado === 'PROGRAMADO' ? mensaje.desde!.slice(11, 16) : '',
    horas: vigente && mensaje.horas ? String(mensaje.horas) : '',
  }
  const [v, setV] = useState(inicial)
  const cambiar = (parte: Partial<typeof v>) => setV((a) => ({ ...a, ...parte }))

  const horas = v.horas ? Number(v.horas) : undefined
  const horasMal = horas !== undefined && !(horas >= 1 && horas <= MAX_HORAS)
  // Al corregir uno que ya se ve no se toca cuándo salió: así no vuelve a contar la caducidad
  const desde = v.programar ? (v.dia && v.hora ? `${v.dia}T${v.hora}` : undefined)
    : mensaje.estado === 'VISIBLE' && mensaje.desde ? mensaje.desde : aDiaHora(new Date())
  const inicio = desde ? new Date(desde) : undefined
  const fin = inicio && horas && !horasMal ? new Date(inicio.getTime() + horas * 3_600_000) : undefined
  const pasada = v.programar && inicio !== undefined && inicio.getTime() <= Date.now()
  const caducada = fin !== undefined && fin.getTime() <= Date.now()
  const nuevo = v.texto.trim() !== inicial.texto || v.programar !== inicial.programar || v.dia !== inicial.dia
    || v.hora !== inicial.hora || v.horas !== inicial.horas || mensaje.estado === 'CADUCADO'
  const listo = v.texto.trim() !== '' && nuevo && desde !== undefined && !horasMal && !pasada && !caducada

  function enviar(e: FormEvent) {
    e.preventDefault()
    if (!listo) return
    const yaVisible = !v.programar && mensaje.estado !== 'VISIBLE'
    publicar.mutate({ texto: v.texto.trim(), desde: yaVisible ? undefined : desde, horas })
  }

  return (
    <form onSubmit={enviar} noValidate className="mx-auto max-w-lg space-y-6 px-5 pb-10">
      {publicar.error && <Aviso>{publicar.error.message}</Aviso>}
      {quitar.error && <Aviso>{quitar.error.message}</Aviso>}

      {mensaje.estado !== 'SIN_MENSAJE' && (
        <Tarjeta className="p-5">
          <div className="flex items-center justify-between gap-3">
            <EtiquetaEstado estado={mensaje.estado} />
            <p className="text-right text-[13px] text-tinta-500">{resumenMensaje(mensaje)}</p>
          </div>
          <p className="mt-3 text-[15px] leading-snug break-words whitespace-pre-line">{mensaje.texto}</p>
          <Boton variante="secundario" bloque className="mt-4" cargando={quitar.isPending}
            icono={<Trash2 className="size-5" aria-hidden />} onClick={() => quitar.mutate()}>
            {mensaje.estado === 'PROGRAMADO' ? 'Cancelar el mensaje' : mensaje.estado === 'VISIBLE' ? 'Quitar ya' : 'Borrar'}
          </Boton>
        </Tarjeta>
      )}

      <Seccion titulo={vigente ? 'Cambiarlo' : 'Nuevo mensaje'}>
        <AreaTexto etiqueta="Sale arriba en la app y al entrar" valor={v.texto}
          placeholder="Versión 1.17.0: ya puedes…" alCambiar={(x) => cambiar({ texto: x.slice(0, MAX_LETRAS) })} />
        {v.texto.length > MAX_LETRAS - 100 && (
          <p className="mt-1.5 px-1 text-[13px] text-tinta-500">{v.texto.length} de {MAX_LETRAS} letras.</p>
        )}
      </Seccion>

      <Seccion titulo="Cuándo sale">
        <div role="radiogroup" aria-label="Cuándo sale" className="grid grid-cols-2 gap-1 rounded-2xl bg-tinta-900/6 p-1">
          {([[false, mensaje.estado === 'VISIBLE' ? 'Ya se ve' : 'Ahora'], [true, 'A una hora']] as const).map(([clave, nombre]) => (
            <button key={nombre} type="button" role="radio" aria-checked={v.programar === clave} onClick={() => cambiar({ programar: clave })}
              className={`h-11 rounded-xl text-[15px] font-semibold ${v.programar === clave ? 'bg-elegido shadow-sm' : 'text-tinta-600'}`}>
              {nombre}
            </button>
          ))}
        </div>
        {v.programar && (
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Campo etiqueta="Día" name="dia" type="date" min={hoy()} value={v.dia} onChange={(e) => cambiar({ dia: e.target.value })} />
            <Campo etiqueta="Hora" name="hora" type="time" value={v.hora} onChange={(e) => cambiar({ hora: e.target.value })} />
          </div>
        )}
        {v.programar && mensaje.estado === 'VISIBLE' && (
          <p className="mt-1.5 px-1 text-[13px] leading-snug text-tinta-600">Solo hay un mensaje a la vez: el que se ve ahora se quitará al programar este.</p>
        )}
        {pasada && <p role="alert" className="mt-1.5 px-1 text-[13px] text-alhena-600">Esa hora ya ha pasado.</p>}
      </Seccion>

      <Seccion titulo="Cuánto dura">
        <Campo etiqueta="Horas (vacío: hasta que lo quites)" name="horas" inputMode="numeric" autoComplete="off" value={v.horas}
          error={horasMal ? `Entre 1 y ${MAX_HORAS.toLocaleString('es-ES')} horas` : caducada ? 'Con esas horas ya habría caducado' : undefined}
          onChange={(e) => cambiar({ horas: e.target.value.replace(/\D/g, '').slice(0, 4) })} />
        <div className="mt-2.5 flex flex-wrap gap-2">
          {HORAS_RAPIDAS.map((h) => (
            <button key={h} type="button" onClick={() => cambiar({ horas: String(h) })}
              className="h-10 rounded-full bg-papel-200 px-4 text-[14px] font-semibold text-tinta-800 active:bg-papel-300">
              {h} h
            </button>
          ))}
        </div>
      </Seccion>

      <div className="space-y-3">
        {listo && (
          <p className="px-1 text-center text-[14px] text-tinta-600">
            {v.programar ? `Saldrá el ${fechaHoraCorta(desde!)}` : mensaje.estado === 'VISIBLE' ? 'Se cambia al momento' : 'Sale en cuanto lo publiques'}
            {fin ? ` y se quitará solo el ${fechaHoraCorta(aDiaHora(fin))}.` : ' y se verá hasta que lo quites.'}
          </p>
        )}
        <Boton type="submit" bloque cargando={publicar.isPending} disabled={!listo} icono={<Megaphone className="size-5" aria-hidden />}>
          {v.programar ? 'Programar' : mensaje.estado === 'VISIBLE' ? 'Guardar cambios' : 'Publicar'}
        </Boton>
      </div>
    </form>
  )
}

function EtiquetaEstado({ estado }: { estado: Mensaje['estado'] }) {
  if (estado === 'VISIBLE') return <Etiqueta tono="bg-oliva-50 text-oliva-600">Visible</Etiqueta>
  if (estado === 'PROGRAMADO') return <Etiqueta tono="bg-azafran-200 text-azafran-700">Programado</Etiqueta>
  return <Etiqueta>Caducado</Etiqueta>
}

/** Fecha y hora sin zona, como las del backend. */
const aDiaHora = (f: Date) => `${aDia(f)}T${String(f.getHours()).padStart(2, '0')}:${String(f.getMinutes()).padStart(2, '0')}`
