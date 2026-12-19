// Una versión antigua de la app registraba un service worker aquí. Este lo sustituye, borra su caché y se
// desregistra, para que ningún móvil se quede con la app vieja.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (evento) => {
  evento.waitUntil((async () => {
    for (const clave of await caches.keys()) await caches.delete(clave)
    await self.registration.unregister()
    for (const cliente of await self.clients.matchAll({ type: 'window' })) cliente.navigate(cliente.url)
  })())
})
