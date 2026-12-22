// One-time cleanup for service workers installed at the site root before
// the web app moved to /app/. It removes the old offline caches and
// unregisters itself so the root always loads the download page.
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.map(key => caches.delete(key)));
      await self.registration.unregister();
      const clients = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of clients) {
        try { await client.navigate(client.url); } catch {}
      }
    } catch {}
  })());
});
