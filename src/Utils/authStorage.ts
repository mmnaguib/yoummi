import { IAuthResponse, IUser } from "../interfaces/Auth";

// كل التعامل مع localStorage الخاص بتسجيل الدخول في مكان واحد
const TOKEN_KEY = "token";
const EXPIRES_KEY = "tokenExpiresAt";
const REFRESH_KEY = "refreshToken";
const REFRESH_EXPIRES_KEY = "refreshExpiresAt";
const USER_KEY = "user";

/** السيرفر بيبعت الوقت UTC من غير Z أحياناً، فنضيفها عشان المتصفح يفهمه صح */
function parseUtc(value: string | null): number {
  if (!value) return 0;
  const iso = /Z|[+-]\d{2}:\d{2}$/.test(value) ? value : `${value}Z`;
  const t = new Date(iso).getTime();
  return isNaN(t) ? 0 : t;
}

/** نجدد التوكن قبل ما يخلص بدقيقة عشان الطلب مايترفضش في النص */
const EXPIRY_MARGIN_MS = 60_000;

const authStorage = {
  save(auth: IAuthResponse) {
    localStorage.setItem(TOKEN_KEY, auth.token);
    localStorage.setItem(EXPIRES_KEY, auth.expiresAtUtc);
    if (auth.refreshToken) {
      localStorage.setItem(REFRESH_KEY, auth.refreshToken);
      localStorage.setItem(REFRESH_EXPIRES_KEY, auth.refreshExpiresAtUtc);
    }
    localStorage.setItem(USER_KEY, JSON.stringify(auth.user));
  },

  /** لو حتة كود عايزة تحفظ توكن من غير refresh (القديم يفضل زي ما هو) */
  saveToken(token: string, expiresAtUtc: string) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(EXPIRES_KEY, expiresAtUtc);
  },

  saveUser(user: IUser) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },

  /** الـ access token لو لسه صالح (من غير ما نمسح حاجة: الـ refresh هيجيب جديد) */
  getToken(): string | null {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return null;
    return parseUtc(localStorage.getItem(EXPIRES_KEY)) - EXPIRY_MARGIN_MS > Date.now() ? token : null;
  },

  /** الـ access token حتى لو قرّب يخلص (للطلبات اللي مش محتاجة نستنى تجديد) */
  getRawToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  },

  getRefreshToken(): string | null {
    const token = localStorage.getItem(REFRESH_KEY);
    if (!token) return null;
    return parseUtc(localStorage.getItem(REFRESH_EXPIRES_KEY)) > Date.now() ? token : null;
  },

  /** المستخدم يعتبر داخل لو عنده access صالح أو refresh يقدر يجدد بيه */
  hasSession(): boolean {
    return !!(authStorage.getToken() || authStorage.getRefreshToken());
  },

  getUser(): IUser | null {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as IUser;
    } catch {
      return null;
    }
  },

  clear() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(EXPIRES_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(REFRESH_EXPIRES_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

export default authStorage;
