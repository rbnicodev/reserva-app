import { useState } from 'react'
import { useNavigate } from 'react-router'
import { ErrorApi } from '../../api/cliente'
import { Cabecera } from '../../componentes/Cabecera'
import { Aviso, Boton, Campo } from '../../componentes/ui'
import { hoy } from '../../lib/fechas'
import { useCategorias, useComunicarGasto } from './api'
import { AreaTexto, BarraAccion, CampoImporte, leerImporte, Selector, SubirJustificante } from './comun'

/** El socio comunica algo que pagó de su bolsillo para el cuartelillo; el tesorero lo revisa y se lo devuelve. */
export function ComunicarGasto() {
  const navigate = useNavigate()
  const { data: categorias } = useCategorias()
  const enviar = useComunicarGasto()
  const [importe, setImporte] = useState('')
  const [concepto, setConcepto] = useState('')
  const [fecha, setFecha] = useState(hoy())
  const [categoriaId, setCategoriaId] = useState<number>()
  const [notas, setNotas] = useState('')
  const [adjuntoId, setAdjuntoId] = useState<number>()
  const valor = leerImporte(importe)
  const valido = valor && concepto.trim() && fecha

  function guardar() {
    if (!valor) return
    enviar.mutate(
      { importe: valor, concepto, fecha, categoriaId, notas, adjuntoId },
      { onSuccess: () => navigate('/pagos', { replace: true }) },
    )
  }

  return (
    <>
      <Cabecera titulo="Gasto adelantado" volver />
      <main className="mx-auto max-w-lg space-y-4 px-5 pb-40">
        <p className="text-[15px] leading-snug text-tinta-600">
          ¿Has comprado algo para el cuartelillo con tu dinero? Apúntalo con la foto del ticket. Cuando el tesorero lo
          apruebe, se te devuelve o se descuenta de lo que debas.
        </p>
        {enviar.error && <Aviso>{enviar.error instanceof ErrorApi ? enviar.error.message : 'No se ha podido enviar.'}</Aviso>}
        <CampoImporte valor={importe} alCambiar={setImporte} />
        <Campo etiqueta="¿Qué has comprado?" name="concepto" value={concepto} maxLength={255}
          onChange={(e) => setConcepto(e.target.value)} placeholder="Bombillas para la terraza" />
        <SubirJustificante adjuntoId={adjuntoId} alCambiar={setAdjuntoId} />
        <Campo etiqueta="Fecha de la compra" name="fecha" type="date" value={fecha} max={hoy()}
          onChange={(e) => setFecha(e.target.value)} />
        <Selector id="categoria" etiqueta="Tipo de gasto (opcional)" valor={categoriaId}
          alCambiar={(v) => setCategoriaId(v ? Number(v) : undefined)}>
          <option value="">No lo sé</option>
          {categorias?.filter((c) => c.tipo === 'GASTO' && c.activa).map((c) => (
            <option key={c.id} value={c.id}>{c.nombre}</option>
          ))}
        </Selector>
        <AreaTexto etiqueta="Notas (opcional)" valor={notas} alCambiar={setNotas} placeholder="Dónde, para qué…" />
      </main>
      <BarraAccion>
        <Boton bloque disabled={!valido} cargando={enviar.isPending} onClick={guardar}>Enviar al tesorero</Boton>
      </BarraAccion>
    </>
  )
}
