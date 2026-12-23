// Solo para las notificaciones push. A propósito no tiene «fetch» ni guarda nada: la app se carga siempre de la red,
// así nadie se queda con una versión antigua.
self.addEventListener('install', () => self.skipWaiting())

self.addEventListener('push', (evento) => {
  const n = evento.data?.json() ?? {}
  evento.waitUntil(
    self.registration.showNotification(n.titulo ?? 'Aljawas', {
      body: n.texto,
      icon: '/icono-192.png',
      badge: '/icono-insignia.png',
      lang: 'es',
      tag: n.etiqueta,
      renotify: Boolean(n.etiqueta),
      data: { ruta: n.ruta ?? '/' },
    }),
  )
})

self.addEventListener('notificationclick', (evento) => {
  evento.notification.close()
  const ruta = evento.notification.data?.ruta ?? '/'
  evento.waitUntil(
    (async () => {
      const [ventana] = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
      if (!ventana) return self.clients.openWindow(ruta)
      ventana.postMessage({ tipo: 'abrir', ruta }) // la app cambia de pantalla sin recargarse (src/main.tsx)
      return ventana.focus()
    })(),
  )
})
