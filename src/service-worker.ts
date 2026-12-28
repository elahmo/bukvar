/// <reference lib="webworker" />
export {}

declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: { url: string; revision: string | null }[]
}

// CRA injects the production HTML, hashed scripts, styles and illustrations.
// Files copied directly from public/ aren't part of that compilation.
const build = self.__WB_MANIFEST
const base = self.registration.scope
const absolute = (path: string) => new URL(path, base).href
const index = absolute('index.html')
const prefix = `bukvar:${base}:`
const version = build.find((asset) => absolute(asset.url) === index)?.revision
// Bump the icon revision when changing only files in public/.
const cacheName = `${prefix}icons2:${version}`
const assets = new Set([
  ...build.map((asset) => absolute(asset.url)),
  ...[
    'manifest.json',
    'favicon.ico',
    'bukvar.svg',
    'bukvar-180.png',
    'bukvar-192.png',
    'bukvar-512.png',
    'bukvar-maskable-512.png',
  ].map(absolute),
])

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      if (!version) throw new Error('Missing Bukvar build revision')
      const cache = await caches.open(cacheName)
      // All or nothing: a partial Pages rollout mustn't replace the last working game.
      await cache.addAll(
        Array.from(assets, (url) => new Request(url, { cache: 'reload' }))
      )
      await self.skipWaiting()
    })()
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const names = await caches.keys()
      await Promise.all(
        names
          .filter((name) => name.startsWith(prefix) && name !== cacheName)
          .map((name) => caches.delete(name))
      )
      await self.clients.claim()
    })()
  )
})

async function launch(request: Request) {
  // Prefer the current deployment. Don't strand an installed player on a
  // stale puzzle schedule, or leave them waiting indefinitely on a weak link.
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 4000)
  try {
    const response = await fetch(request, {
      cache: 'no-cache',
      signal: controller.signal,
    })
    if (response.ok) return response
    return (await caches.match(index, { cacheName })) ?? response
  } catch {
    return (await caches.match(index, { cacheName })) ?? Response.error()
  } finally {
    clearTimeout(timer)
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event
  if (request.method !== 'GET' || !request.url.startsWith(base)) return
  if (request.mode === 'navigate') {
    const url = new URL(request.url)
    url.search = ''
    url.hash = ''
    if (url.href === base || url.href === index)
      event.respondWith(launch(request))
  } else if (assets.has(request.url)) {
    event.respondWith(
      caches
        .match(request.url, { cacheName })
        .then((hit) => hit ?? fetch(request))
    )
  }
})
