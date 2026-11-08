/*
 * Service worker de Pancis Hub.
 *
 * Estrategia deliberadamente conservadora (docs/SECURITY.md):
 * - NUNCA cachea peticiones a Supabase ni datos de usuario.
 * - Navegaciones: red primero; si no hay conexion, pagina /offline.
 * - Estaticos inmutables (_next/static, iconos, logos): cache primero.
 */
const CACHE_NAME = "pancis-hub-v3";
const PRECACHE = [
  "/offline",
  "/logo.png",
  "/logo-dark.png",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-192-app.png",
];
const LOCAL_HOSTNAMES = new Set(["localhost", "127.0.0.1", "0.0.0.0"]);
const IS_LOCAL_DEV = LOCAL_HOSTNAMES.has(self.location.hostname);

self.addEventListener("install", (event) => {
  if (IS_LOCAL_DEV) {
    event.waitUntil(self.skipWaiting());
    return;
  }

  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  if (IS_LOCAL_DEV) {
    event.waitUntil(
      caches
        .keys()
        .then((keys) =>
          Promise.all(
            keys
              .filter((key) => key.startsWith("pancis-hub-"))
              .map((key) => caches.delete(key)),
          ),
        )
        .then(() => self.registration.unregister())
        .then(() => self.clients.matchAll({ type: "window" }))
        .then((clients) => {
          clients.forEach((client) => client.navigate(client.url));
        }),
    );
    return;
  }

  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

function isSupabaseRequest(url) {
  return (
    url.hostname.endsWith(".supabase.co") ||
    url.port === "54321" ||
    url.pathname.startsWith("/auth/") ||
    url.pathname.startsWith("/rest/") ||
    url.pathname.startsWith("/storage/")
  );
}

function isImmutableAsset(url) {
  return (
    url.pathname.startsWith("/icons/") ||
    // El maniqui 3D (1,3 MB): la version va en `?v=`, asi que un modelo
    // nuevo es otra URL y no hace falta revalidar.
    url.pathname.startsWith("/anatomy/") ||
    url.pathname === "/logo.png" ||
    url.pathname === "/logo-dark.png"
  );
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || isSupabaseRequest(url)) return;
  if (url.pathname.startsWith("/_next/")) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(() =>
        caches
          .match("/offline")
          .then(
            (cached) => cached ?? new Response("Sin conexion", { status: 503 }),
          ),
      ),
    );
    return;
  }

  if (isImmutableAsset(url)) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ??
          fetch(request).then((response) => {
            if (response.ok) {
              const copy = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
            }
            return response;
          }),
      ),
    );
  }
});

/* Recordatorios (vista movil, oct 2026): los manda /api/cron/recordatorios. */
self.addEventListener("push", (event) => {
  let data = { title: "Pancis Hub", body: "", url: "/" };
  try {
    data = { ...data, ...event.data.json() };
  } catch {
    /* Sin datos legibles, el aviso generico. */
  }
  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      // El copiloto manda una etiqueta por pregunta: un aviso por respuesta.
      ...(data.tag ? { tag: data.tag } : {}),
      data: { url: data.url },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = event.notification.data?.url ?? "/";
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clients) => {
        const abierta = clients.find((c) => "focus" in c);
        if (abierta) {
          abierta.navigate(url);
          return abierta.focus();
        }
        return self.clients.openWindow(url);
      }),
  );
});
