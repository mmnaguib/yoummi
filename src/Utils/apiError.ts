import axios from "axios";

/**
 * بيطلّع رسالة خطأ مفهومة من رد السيرفر، أياً كان شكله:
 * - { message: "..." }                      ← رسائلنا في الكنترولرز
 * - { message, errors: ["..."] }            ← أخطاء Identity (الباسورد مثلاً)
 * - { title, errors: { Email: ["..."] } }   ← أخطاء الـ validation التلقائية من ASP.NET
 */
export function getErrorMessage(error: unknown, fallback = "حدث خطأ، حاول مرة أخرى"): string {
  if (!axios.isAxiosError(error)) return fallback;

  if (!error.response) {
    return "تعذر الاتصال بالسيرفر، تأكد إنه شغال";
  }

  const data = error.response.data as
    | { message?: string; title?: string; errors?: string[] | Record<string, string[]> }
    | undefined;

  if (!data) return fallback;

  if (Array.isArray(data.errors) && data.errors.length > 0) {
    return [data.message, ...data.errors].filter(Boolean).join("\n");
  }

  if (data.errors && typeof data.errors === "object") {
    const messages = Object.values(data.errors).flat();
    if (messages.length > 0) return messages.join("\n");
  }

  return data.message ?? data.title ?? fallback;
}
