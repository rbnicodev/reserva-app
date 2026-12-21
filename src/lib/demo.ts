/**
 * Build de demostración (VITE_DEMO=true): se publica aparte, contra el backend de demo. Cada entrada crea una peña
 * inventada solo para quien entra, que el backend borra a la hora. Credenciales públicas, también en el README.
 */
export const ES_DEMO = import.meta.env.VITE_DEMO === 'true'

export const CUENTAS_DEMO = {
  socio: { email: 'socio@demo', password: 'demo' },
  junta: { email: 'junta@demo', password: 'demo' },
} as const

/** El backend borra la demo a los 60 minutos de crearla. */
const DURACION_MS = 60 * 60 * 1000
const CLAVE_INICIO = 'aljawas.demo.desde'

export function marcarInicioDemo() {
  localStorage.setItem(CLAVE_INICIO, String(Date.now()))
}

/** True si la demo de esta sesión ya se ha borrado (o está a punto) en el servidor. */
export function demoCaducada() {
  const desde = Number(localStorage.getItem(CLAVE_INICIO))
  return !desde || Date.now() - desde > DURACION_MS - 30_000
}

export function olvidarDemo() {
  localStorage.removeItem(CLAVE_INICIO)
}

export const AVISO_DEMO_CADUCADA = 'La demo ha caducado y sus datos se han borrado. Entra otra vez para empezar de cero.'
