/* =========================================================================
   Service Worker — يومي
   1) يخلّي الموقع يتثبت كتطبيق (PWA) ويفتح بسرعة حتى لو النت ضعيف
   2) يستقبل إشعارات Web Push ويعرضها حتى لو الموقع مقفول
   ========================================================================= */

const VERSION = "v3";
const SHELL_CACHE = `yawmi-shell-${VERSION}`;
const ASSET_CACHE = `yawmi-assets-${VERSION}`;
const SHELL = ["/", "/index.html", "/manifest.json", "/icons/icon-192.png", "/icons/icon-512.png", "/icons/badge-96.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL))
      .catch(() => undefined)
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((k) => k.startsWith("yawmi-") && k !== SHELL_CACHE && k !== ASSET_CACHE).map((k) => caches.delete(k)),
      );
      await self.clients.claim();
    })(),
  );
});

/** ملفات الـ build اللي في اسمها hash (main.1a2b3c.js) مابتتغيرش، فناخدها من الكاش على طول */
const isHashed = (url) => /\.[0-9a-f]{8,}\.(?:js|css|woff2?|png|svg|jpg|jpeg|webp)$/i.test(url.pathname);
const isFont = (url) => url.hostname === "fonts.gstatic.com" || url.hostname === "fonts.googleapis.com";

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);

  // الـ API مش بنكاشه: البيانات لازم تبقى طازة
  if (url.origin !== self.location.origin && !isFont(url)) return;
  if (url.pathname.startsWith("/sockjs-node") || url.pathname.includes("hot-update")) return;

  // فتح صفحة: من النت الأول، ولو مفيش نت نرجّع الـ index المحفوظ
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(SHELL_CACHE).then((c) => c.put("/index.html", copy)).catch(() => undefined);
          return res;
        })
        .catch(async () => (await caches.match("/index.html")) || (await caches.match("/")) || Response.error()),
    );
    return;
  }

  // ملفات ثابتة: الكاش الأول (للملفات اللي اسمها فيه hash والخطوط)
  if (isHashed(url) || isFont(url)) {
    event.respondWith(
      caches.match(request).then(
        (cached) =>
          cached ||
          fetch(request).then((res) => {
            if (res.ok || res.type === "opaque") {
              const copy = res.clone();
              caches.open(ASSET_CACHE).then((c) => c.put(request, copy));
            }
            return res;
          }),
      ),
    );
    return;
  }

  // باقي الملفات: من النت الأول، والكاش احتياطي
  event.respondWith(
    fetch(request)
      .then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(ASSET_CACHE).then((c) => c.put(request, copy));
        }
        return res;
      })
      .catch(() => caches.match(request).then((r) => r || Response.error())),
  );
});

/* ============================ الإشعارات ============================ */

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { title: "يومي", body: event.data ? event.data.text() : "" };
  }

  const title = data.title || "يومي";
  const options = {
    body: data.body || "",
    icon: data.icon || "/icons/icon-192.png",
    badge: data.badge || "/icons/badge-96.png",
    tag: data.tag || "general",
    renotify: true,
    silent: false,
    requireInteraction: !!data.requireInteraction,
    dir: "rtl",
    lang: "ar",
    vibrate: [120, 60, 120],
    timestamp: data.sentAt ? Date.parse(data.sentAt) : Date.now(),
    data: { url: data.url || "/" },
  };

  event.waitUntil(
    (async () => {
      await self.registration.showNotification(title, options);
      // لو الموقع مفتوح: نبلّغه عشان يشغّل الصوت (الأذان أو صوت التنبيه)
      const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      all.forEach((c) => c.postMessage({ type: "push-sound", tag: options.tag }));
    })(),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL((event.notification.data && event.notification.data.url) || "/", self.location.origin).href;

  event.waitUntil(
    (async () => {
      const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      // لو الموقع مفتوح: نروحله ونفتح الصفحة المطلوبة
      for (const client of all) {
        if (new URL(client.url).origin === self.location.origin && "focus" in client) {
          await client.focus();
          if ("navigate" in client) {
            try {
              await client.navigate(target);
            } catch {
              client.postMessage({ type: "navigate", url: target });
            }
          }
          return;
        }
      }
      await self.clients.openWindow(target);
    })(),
  );
});

/** التطبيق بيبعت رسالة عشان يفعّل النسخة الجديدة فوراً */
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") self.skipWaiting();
});
