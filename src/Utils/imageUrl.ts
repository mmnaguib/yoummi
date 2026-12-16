import axiosInstance from "../Services/axiosInstance";

/**
 * السيرفر بيرجّع مسار نسبي زي /uploads/users/x.jpg
 * والصورة متخزنة على سيرفر الـ API مش على سيرفر React، فبنضيف له أصل الـ API.
 */
export function resolveImageUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (/^(https?:|data:|blob:)/i.test(url)) return url;

  try {
    const origin = new URL(axiosInstance.defaults.baseURL ?? "", window.location.origin).origin;
    return `${origin}${url.startsWith("/") ? "" : "/"}${url}`;
  } catch {
    return url;
  }
}
