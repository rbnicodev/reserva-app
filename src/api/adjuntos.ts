import { useQuery } from '@tanstack/react-query'
import { ErrorApi, fetchConSesion, type Esquemas } from './cliente'

const BASE = import.meta.env.VITE_API_URL ?? ''
const LADO_MAXIMO = 1600

export type Ambito = 'TESORERIA' | 'TABLON'

/**
 * Reduce una foto a 1600 px de lado y JPEG antes de subirla: una foto de móvil pasa de 4-8 MB a unos 300 KB.
 * Si el navegador no sabe leerla (HEIC en Android, PDF...), se devuelve tal cual.
 */
async function comprimir(archivo: File): Promise<Blob> {
  if (!archivo.type.startsWith('image/') || archivo.type === 'image/gif') return archivo
  try {
    const imagen = await createImageBitmap(archivo)
    const escala = Math.min(1, LADO_MAXIMO / Math.max(imagen.width, imagen.height))
    if (escala === 1 && archivo.size < 1_000_000) return archivo
    const lienzo = document.createElement('canvas')
    lienzo.width = Math.round(imagen.width * escala)
    lienzo.height = Math.round(imagen.height * escala)
    lienzo.getContext('2d')!.drawImage(imagen, 0, 0, lienzo.width, lienzo.height)
    const blob = await new Promise<Blob | null>((ok) => lienzo.toBlob(ok, 'image/jpeg', 0.82))
    return blob && blob.size < archivo.size ? blob : archivo
  } catch {
    return archivo
  }
}

/** Sube un archivo (comprimido si es una foto) y devuelve su id. */
export async function subirAdjunto(archivo: File, ambito: Ambito): Promise<Esquemas['AdjuntoResponse']> {
  const contenido = await comprimir(archivo)
  if (ambito === 'TABLON' && /hei[cf]/i.test(contenido.type || archivo.name)) {
    // Los navegadores (salvo Safari) no saben mostrar HEIC: en el tablón no la vería casi nadie
    throw new ErrorApi(415, 'TIPO_NO_PERMITIDO', 'Esta foto está en formato HEIC y no se puede mostrar. Prueba a elegirla desde la galería o hazle una captura.')
  }
  const nombre = contenido === archivo ? archivo.name : archivo.name.replace(/\.[^.]+$/, '') + '.jpg'
  const formulario = new FormData()
  formulario.append('archivo', contenido, nombre)
  formulario.append('ambito', ambito)
  let respuesta: Response
  try {
    respuesta = await fetchConSesion(new Request(`${BASE}/api/adjuntos`, { method: 'POST', body: formulario }))
  } catch {
    throw new ErrorApi(0, 'SIN_CONEXION', 'No hay conexión con el servidor. Inténtalo de nuevo.')
  }
  const cuerpo = await respuesta.json().catch(() => ({}))
  if (!respuesta.ok) {
    throw new ErrorApi(respuesta.status, cuerpo.error ?? 'ERROR', cuerpo.message ?? 'No se ha podido subir el archivo.')
  }
  return cuerpo.data
}

/** El archivo como URL local (blob), porque la descarga necesita el token. No cambia nunca: se guarda en caché. */
export function useArchivo(id?: number) {
  return useQuery({
    queryKey: ['adjunto', id],
    enabled: Boolean(id),
    staleTime: Infinity,
    gcTime: 30 * 60_000,
    queryFn: async () => {
      const respuesta = await fetchConSesion(new Request(`${BASE}/api/adjuntos/${id}`))
      if (!respuesta.ok) throw new ErrorApi(respuesta.status, 'NO_ENCONTRADO', 'No se ha podido abrir el archivo')
      const blob = await respuesta.blob()
      return { url: URL.createObjectURL(blob), tipo: blob.type }
    },
  })
}
