import { useEffect, useState } from "react";
import { isIOS, isStandalone } from "./push";

/** حدث beforeinstallprompt (مش موجود في أنواع TypeScript) */
export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

let deferred: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

/** لازم يتنادى بدري (في index.tsx) عشان الحدث بيحصل أول ما الصفحة تفتح */
export function captureInstallPrompt() {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as BeforeInstallPromptEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    notify();
  });
}

export async function promptInstall() {
  if (!deferred) return false;
  await deferred.prompt();
  const choice = await deferred.userChoice.catch(() => ({ outcome: "dismissed" as const }));
  deferred = null;
  notify();
  return choice.outcome === "accepted";
}

/** حالة التثبيت: canPrompt = نقدر نظهر نافذة التثبيت، iosHint = محتاج نشرح الخطوات يدوي */
export function useInstallState() {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);

  const installed = isStandalone();
  return {
    installed,
    canPrompt: !installed && !!deferred,
    iosHint: !installed && isIOS(),
  };
}
