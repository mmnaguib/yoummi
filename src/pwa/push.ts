import NotificationServices from "../Services/NotificationServices";

/** هل المتصفح ده بيدعم Web Push؟ */
export const isPushSupported = () =>
  typeof window !== "undefined" &&
  "serviceWorker" in navigator &&
  "PushManager" in window &&
  "Notification" in window;

export const isIOS = () =>
  /iphone|ipad|ipod/i.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

/** شغال كتطبيق متثبت (مش جوه المتصفح) */
export const isStandalone = () =>
  window.matchMedia?.("(display-mode: standalone)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

export type PushPermission = NotificationPermission | "unsupported";

export const pushPermission = (): PushPermission => (isPushSupported() ? Notification.permission : "unsupported");

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

/** اسم مختصر للجهاز عشان يبان في الإعدادات */
export function deviceName() {
  const ua = navigator.userAgent;
  const os = /android/i.test(ua)
    ? "Android"
    : isIOS()
      ? "iPhone/iPad"
      : /windows/i.test(ua)
        ? "Windows"
        : /mac os/i.test(ua)
          ? "Mac"
          : /linux/i.test(ua)
            ? "Linux"
            : "جهاز";
  const browser = /edg\//i.test(ua)
    ? "Edge"
    : /chrome|crios/i.test(ua)
      ? "Chrome"
      : /firefox|fxios/i.test(ua)
        ? "Firefox"
        : /safari/i.test(ua)
          ? "Safari"
          : "";
  return `${os}${browser ? ` · ${browser}` : ""}${isStandalone() ? " (تطبيق)" : ""}`;
}

async function registration() {
  const reg = await navigator.serviceWorker.getRegistration();
  if (reg) return navigator.serviceWorker.ready;
  await navigator.serviceWorker.register(`${process.env.PUBLIC_URL || ""}/sw.js`);
  return navigator.serviceWorker.ready;
}

export async function currentSubscription() {
  if (!isPushSupported()) return null;
  const reg = await registration();
  return reg.pushManager.getSubscription();
}

/**
 * يطلب الإذن ويشترك الجهاز ده ويسجله على السيرفر.
 * بيرمي Error برسالة عربي لو حاجة فشلت.
 */
export async function enablePush() {
  if (!isPushSupported()) {
    throw new Error(
      isIOS() && !isStandalone()
        ? "على الآيفون لازم تضيف الموقع للشاشة الرئيسية الأول (مشاركة ← إضافة إلى الشاشة الرئيسية) وبعدين تفعّل الإشعارات من جوه التطبيق"
        : "المتصفح ده مش بيدعم الإشعارات",
    );
  }

  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    throw new Error(
      permission === "denied"
        ? "الإشعارات مقفولة للموقع ده من إعدادات المتصفح — افتحها من علامة القفل جنب العنوان"
        : "لازم توافق على الإشعارات عشان توصلك",
    );
  }

  const reg = await registration();
  const publicKey = await NotificationServices.publicKey();
  const key = urlBase64ToUint8Array(publicKey);

  let sub = await reg.pushManager.getSubscription();
  // لو الاشتراك القديم بمفتاح مختلف (السيرفر غيّر المفاتيح) نعمل واحد جديد
  if (sub) {
    const oldKey = sub.options?.applicationServerKey;
    const same =
      oldKey && new Uint8Array(oldKey).length === key.length && new Uint8Array(oldKey).every((b, i) => b === key[i]);
    if (!same) {
      await sub.unsubscribe().catch(() => undefined);
      sub = null;
    }
  }
  if (!sub) {
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  }

  return NotificationServices.subscribe(sub.toJSON(), deviceName());
}

/** يلغي اشتراك الجهاز ده بس (الأجهزة التانية زي ما هي) */
export async function disablePush() {
  const sub = await currentSubscription().catch(() => null);
  if (!sub) return null;
  const endpoint = sub.endpoint;
  await sub.unsubscribe().catch(() => undefined);
  return NotificationServices.unsubscribe(endpoint).catch(() => null);
}

/**
 * عند فتح التطبيق: لو الجهاز مشترك نأكد التسجيل على السيرفر للمستخدم الحالي
 * (مفيد لو المستخدم اتغير أو الاشتراك اتجدد).
 */
export async function syncPushSubscription() {
  try {
    if (!isPushSupported() || Notification.permission !== "granted") return;
    const sub = await currentSubscription();
    if (sub) await NotificationServices.subscribe(sub.toJSON(), deviceName());
  } catch {
    /* مش مشكلة */
  }
}

/** عند تسجيل الخروج: الجهاز ده ميستقبلش إشعارات الحساب ده تاني */
export async function detachPushOnLogout() {
  try {
    const sub = await currentSubscription();
    if (sub) await NotificationServices.unsubscribe(sub.endpoint);
  } catch {
    /* مش مشكلة */
  }
}
