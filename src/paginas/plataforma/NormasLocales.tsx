import { useState } from 'react'
import { useParams } from 'react-router'
import { Cabecera } from '../../componentes/Cabecera'
import { Hoja } from '../../componentes/Hoja'
import { Aviso, Boton } from '../../componentes/ui'
import { EditorNormas, GRUPOS, type GrupoNormas, type Norma } from '../ajustes/Normas'
import { esCuota, useGuardarNormasLocal, useGuardarValoresComunes, useLocal, useNormasLocal, useValoresComunes } from './api'
import { SinDatos } from './comun'

const AVISO_DEUDAS: Norma = {
  clave: 'tesoreria.dia_aviso_deudas', titulo: 'Aviso de deudas', ayuda: 'Día del mes en que se avisa por email a quien debe dinero.',
  valores: [...Array.from({ length: 29 }, (_, i) => i), 31], maximo: 31,
  mostrar: (n) => (n === 0 ? 'No se envía' : n >= 31 ? 'Último día' : `Día ${n}`),
}
const DIA_CUOTA: Norma = {
  clave: 'tesoreria.dia_carga_cuota', titulo: 'Día en que se carga la cuota',
  ayuda: 'Del mes anterior, para quien la paga por adelantado, o el día 1 de su mes.',
  valores: [...Array.from({ length: 28 }, (_, i) => i + 1), 31, 0], maximo: 31,
  mostrar: (n) => (n === 0 ? 'Día 1 de su mes' : n >= 31 ? 'Último día' : `Día ${n}`),
}
const CUOTA: Norma = {
  clave: 'tesoreria.cuota_mensual', titulo: 'Cuota mensual', ayuda: 'Solo para locales nuevos; después la decide cada uno.',
  valores: Array.from({ length: 101 }, (_, i) => i), maximo: 100,
  mostrar: (n) => (n === 0 ? 'Sin cuota' : `${String(n).replace('.', ',')} €`),
}
/** Nombre corto de una norma, para el registro de cambios. */
export const tituloNorma = (clave: string) =>
  [...GRUPOS.flatMap((g) => g.normas), AVISO_DEUDAS, DIA_CUOTA, CUOTA].find((n) => n.clave === clave)?.titulo

const conTesoreria = (normas: Norma[]): GrupoNormas[] => [...GRUPOS, { titulo: 'Tesorería', normas }]

/** Las normas de un local, las mismas que ve su junta. La cuota no: genera cargos y la decide el local. */
export function NormasLocal() {
  const id = Number(useParams().id)
  const { data: local } = useLocal(id)
  const consulta = useNormasLocal(id)
  const guardar = useGuardarNormasLocal(id)
  if (!consulta.data) return <><Cabecera titulo="Normas" volver /><SinDatos consulta={consulta} /></>
  return (
    <EditorNormas titulo="Normas" grupos={conTesoreria([AVISO_DEUDAS, DIA_CUOTA])} parametros={consulta.data} guardando={guardar.isPending}
      error={guardar.error} alGuardar={(cambios, alTerminar) => guardar.mutate(cambios, { onSuccess: alTerminar })}
      intro={<p className="px-1 text-[14px] leading-snug text-tinta-600">Solo de <b>{local?.nombre ?? 'este local'}</b>. Su junta también puede cambiarlas.</p>} />
  )
}

/** Valores con los que nace cada local, que también se pueden llevar a los que ya existen. */
export function ValoresComunes() {
  const consulta = useValoresComunes()
  const guardar = useGuardarValoresComunes()
  const [pendiente, setPendiente] = useState<{ cambios: Record<string, string>; alTerminar: () => void }>()
  if (!consulta.data) return <><Cabecera titulo="Normas comunes" volver /><SinDatos consulta={consulta} /></>

  const claves = Object.keys(pendiente?.cambios ?? {})
  const soloCuota = claves.length > 0 && claves.every(esCuota)
  const enviar = (enTodos: boolean) => pendiente && guardar.mutate({ cambios: pendiente.cambios, enTodos }, {
    onSuccess: () => { pendiente.alTerminar(); setPendiente(undefined) },
  })
  const enviando = guardar.isPending ? guardar.variables.enTodos : undefined

  return (
    <>
      <EditorNormas titulo="Normas comunes" grupos={conTesoreria([AVISO_DEUDAS, DIA_CUOTA, CUOTA])} parametros={consulta.data}
        guardando={guardar.isPending} error={guardar.error}
        alGuardar={(cambios, alTerminar) => { guardar.reset(); setPendiente({ cambios, alTerminar }) }}
        intro={<p className="px-1 text-[14px] leading-snug text-tinta-600">Con estas normas empieza cada local nuevo. Después, su junta puede cambiarlas.</p>} />
      <Hoja abierta={Boolean(pendiente)} alCerrar={() => setPendiente(undefined)} titulo="¿Dónde se aplica?">
        <div className="space-y-3">
          {guardar.error && <Aviso>{guardar.error.message}</Aviso>}
          <p className="text-[15px] leading-relaxed text-tinta-600">
            {soloCuota
              ? 'La cuota solo se cambia para los locales nuevos: cada local decide la suya.'
              : `Si lo aplicas a todos, sustituye lo que haya puesto la junta de cada local.${claves.some(esCuota) ? ' La cuota no: cada local decide la suya.' : ''}`}
          </p>
          <Boton bloque cargando={enviando === false} disabled={guardar.isPending} onClick={() => enviar(false)}>Solo en los locales nuevos</Boton>
          {!soloCuota && (
            <Boton bloque variante="secundario" cargando={enviando === true} disabled={guardar.isPending} onClick={() => enviar(true)}>
              En todos los locales
            </Boton>
          )}
        </div>
      </Hoja>
    </>
  )
}
