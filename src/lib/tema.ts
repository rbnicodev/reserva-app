import { useSyncExternalStore } from 'react'

/**
 * Modo claro u oscuro. Por defecto, el del sistema (y cambia con él). Si se elige otro con el botón, se guarda en este
 * dispositivo hasta que termina la sesión (ver AuthProvider): al volver a entrar manda otra vez el sistema.
 * El color de cada modo está en styles.css; index.html lo aplica antes de pintar para que no haya destello.
 */
export type Tema = 'claro' | 'oscuro'

const CLAVE = 'aljawas.tema'
const sistema = window.matchMedia('(prefers-color-scheme: dark)')

function temaActual(): Tema {
  const elegido = localStorage.getItem(CLAVE)
  if (elegido === 'claro' || elegido === 'oscuro') return elegido
  return sistema.matches ? 'oscuro' : 'claro'
}

const leerAplicado = () => (document.documentElement.dataset.tema === 'oscuro' ? 'oscuro' : 'claro') as Tema

const oyentes = new Set<() => void>()

function aplicar() {
  document.documentElement.dataset.tema = temaActual()
  oyentes.forEach((o) => o())
}

aplicar()
sistema.addEventListener('change', aplicar)
window.addEventListener('storage', aplicar) // otra pestaña

export function elegirTema(tema: Tema) {
  localStorage.setItem(CLAVE, tema)
  aplicar()
}

/** Vuelve a seguir al sistema. */
export function olvidarTema() {
  localStorage.removeItem(CLAVE)
  aplicar()
}

export function useTema(): Tema {
  return useSyncExternalStore((o) => {
    oyentes.add(o)
    return () => oyentes.delete(o)
  }, leerAplicado)
}
