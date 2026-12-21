// Retire the old editor cache. Never reload open tabs or delete users' drafts.
self.addEventListener('install', (event) => event.waitUntil(self.skipWaiting()))
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      const keys = await caches.keys()
      await Promise.all(
        keys.filter((key) => /^siya-[0-9a-f]{16}$/.test(key)).map((key) => caches.delete(key)),
      )
      await self.clients.claim()
      await self.registration.unregister()
    })(),
  ),
)
