import { api, pedirPagina, type Esquemas } from '../../api/cliente'

type Socio = Esquemas['UsuarioResponseDto']

async function todos(bajas: boolean): Promise<Socio[]> {
  const lista: Socio[] = []
  for (let page = 1; ; page++) {
    const { datos, hayMas } = await pedirPagina(api.GET('/api/users', { params: { query: { page, pageSize: 100, bajas } } }))
    lista.push(...(datos ?? []))
    if (!hayMas) return lista
  }
}

const COLUMNAS: [string, (s: Socio) => string | number | undefined][] = [
  ['Nº socio', (s) => s.numeroSocio],
  ['Nombre y apellidos', (s) => s.nombre],
  ['DNI/NIE', (s) => s.dni],
  ['Fecha de nacimiento', (s) => fecha(s.fechaNacimiento)],
  ['Domicilio', (s) => s.direccion],
  ['C.P.', (s) => s.codigoPostal],
  ['Localidad', (s) => s.localidad],
  ['Provincia', (s) => s.provincia],
  ['Teléfono', (s) => s.telefono],
  ['Email', (s) => s.email],
  ['Fecha de alta', (s) => fecha(s.fechaAlta)],
  ['Fecha de baja', (s) => fecha(s.fechaBaja)],
  ['Perfil', (s) => s.perfilNombre],
]

const fecha = (dia?: string) => (dia ? dia.split('-').reverse().join('/') : '')

function celda(v: string | number | undefined): string {
  const t = v == null ? '' : String(v)
  return /[";\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t
}

/**
 * Libro de socios (altas y bajas, por número) en CSV con «;» y BOM, que Excel abre bien en español.
 */
export async function descargarLibroDeSocios() {
  const socios = [...(await todos(false)), ...(await todos(true))]
    .sort((a, b) => (a.numeroSocio ?? 1e9) - (b.numeroSocio ?? 1e9))
  const filas = [COLUMNAS.map(([t]) => t), ...socios.map((s) => COLUMNAS.map(([, f]) => celda(f(s))))]
  const csv = '\uFEFF' + filas.map((f) => f.join(';')).join('\r\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `libro-de-socios-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
