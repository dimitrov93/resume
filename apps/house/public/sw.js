// Keeps the app shell available with a weak signal. Household data is never cached here.
const CACHE = 'house-v1'
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  ),
)
self.addEventListener('fetch', (e) => {
  const { request } = e
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== location.origin) return
  const isAsset = url.pathname.startsWith('/_next/static/')
  if (!isAsset && request.mode !== 'navigate') return
  e.respondWith(
    (async () => {
      const cache = await caches.open(CACHE)
      if (isAsset) {
        const hit = await cache.match(request)
        if (hit) return hit
      }
      try {
        const res = await fetch(request)
        if (res.ok) cache.put(request, res.clone())
        return res
      } catch (err) {
        const hit = await cache.match(request, { ignoreSearch: true })
        if (hit) return hit
        throw err
      }
    })(),
  )
})

self.addEventListener('push', (e) => {
  const { title, body, url, tag = 'prices' } = e.data?.json() ?? {}
  // iPhone takes the permission away when a push shows nothing.
  e.waitUntil(self.registration.showNotification(title ?? 'Вкъщи', { body, icon: '/icon-192.png', tag, renotify: true, data: { url: url ?? '/' } }))
})
self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const { url } = e.notification.data
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (windows) => {
      const open = windows[0]
      if (!open) return self.clients.openWindow(url)
      await open.focus()
      return open.navigate(url).catch(() => self.clients.openWindow(url))
    }),
  )
})
