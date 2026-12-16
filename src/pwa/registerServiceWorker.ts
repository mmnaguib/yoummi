import { playForTag, unlockAudioOnFirstTap } from "./sound";

/**
 * تسجيل الـ Service Worker (public/sw.js).
 * بيشتغل على https أو localhost بس (شرط المتصفحات).
 */
export function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;

  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register(`${process.env.PUBLIC_URL || ""}/sw.js`)
      .then((reg) => {
        // نسخة جديدة نزلت: نفعّلها على طول
        reg.addEventListener("updatefound", () => {
          const worker = reg.installing;
          worker?.addEventListener("statechange", () => {
            if (worker.state === "installed" && navigator.serviceWorker.controller) {
              worker.postMessage({ type: "SKIP_WAITING" });
            }
          });
        });
        // نتأكد من التحديثات كل ساعة لو التطبيق فضل مفتوح
        window.setInterval(() => reg.update().catch(() => undefined), 60 * 60 * 1000);
      })
      .catch(() => undefined);
  });

  unlockAudioOnFirstTap();

  navigator.serviceWorker.addEventListener("message", (event) => {
    // الـ SW ممكن يطلب نروح لصفحة (لما المستخدم يضغط على إشعار)
    if (event.data?.type === "navigate" && typeof event.data.url === "string") {
      window.location.href = event.data.url;
    }
    // وصل إشعار والموقع مفتوح: نشغّل الصوت
    if (event.data?.type === "push-sound") {
      playForTag(event.data.tag);
    }
  });
}
