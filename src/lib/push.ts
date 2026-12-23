import { api, pedir, type Esquemas } from '../api/cliente'

export type PreferenciaPush = Esquemas['PreferenciaPushDto']
export type TipoPush = NonNullable<PreferenciaPush['tipo']>

const esIos = () =>
  /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.userAgent.includes('Mac') && navigator.maxTouchPoints > 1)

/** En iPhone solo existen para la app añadida a la pantalla de inicio (iOS 16.4 o posterior). */
export function soporte(): 'si' | 'instalar' | 'no' {
  if ('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window) return 'si'
  return esIos() && !matchMedia('(display-mode: standalone)').matches ? 'instalar' : 'no'
}

async function suscripcionActual(): Promise<PushSubscription | null> {
  if (soporte() !== 'si' || Notification.permission !== 'granted') return null
  const registro = await navigator.serviceWorker.getRegistration('/')
  return (await registro?.pushManager.getSubscription()) ?? null
}

function registrar(suscripcion: PushSubscription, silenciados?: TipoPush[]) {
  const { endpoint, keys } = suscripcion.toJSON()
  return pedir(
    api.PUT('/api/notificaciones/dispositivo', { body: { endpoint, p256dh: keys?.p256dh, auth: keys?.auth, silenciados } }),
  )
}

/** Pone al día este dispositivo en el servidor y devuelve qué recibe; null si no están activadas. */
export async function sincronizar(silenciados?: TipoPush[]): Promise<PreferenciaPush[] | null> {
  const suscripcion = await suscripcionActual()
  return suscripcion ? registrar(suscripcion, silenciados) : null
}

/** Hay que llamarlo desde una pulsación: si no, el navegador no pregunta. Devuelve null si el usuario no da permiso. */
export async function activar(clavePublica: string): Promise<PreferenciaPush[] | null> {
  if ((await Notification.requestPermission()) !== 'granted') return null
  await navigator.serviceWorker.register('/sw.js')
  const registro = await navigator.serviceWorker.ready
  // Una suscripción anterior puede estar caducada o ser de otra clave: se empieza de cero
  await (await registro.pushManager.getSubscription())?.unsubscribe()
  const suscripcion = await registro.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: aBytes(clavePublica),
  })
  try {
    return await registrar(suscripcion)
  } catch (e) {
    await suscripcion.unsubscribe()
    throw e
  }
}

/** Al apagarlas o al cerrar sesión, antes de borrar los tokens. Sin conexión, el servidor lo descubre al enviar. */
export async function desactivar(): Promise<void> {
  const suscripcion = await suscripcionActual()
  if (!suscripcion) return
  try {
    await api.POST('/api/notificaciones/dispositivo/baja', { body: { endpoint: suscripcion.endpoint } })
  } catch {
    // Al deshacer la suscripción ya no llega nada
  }
  await suscripcion.unsubscribe()
}

export async function probar(): Promise<void> {
  const suscripcion = await suscripcionActual()
  if (suscripcion) await pedir(api.POST('/api/notificaciones/prueba', { body: { endpoint: suscripcion.endpoint } }))
}

function aBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const texto = atob(base64url.replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(texto, (c) => c.charCodeAt(0))
}
