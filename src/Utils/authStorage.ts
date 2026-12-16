import { IAuthResponse, IUser } from "../interfaces/Auth";

// كل التعامل مع localStorage الخاص بتسجيل الدخول في مكان واحد
const TOKEN_KEY = "token";
const EXPIRES_KEY = "tokenExpiresAt";
const USER_KEY = "user";

const authStorage = {
  save(auth: IAuthResponse) {
    localStorage.setItem(TOKEN_KEY, auth.token);
    localStorage.setItem(EXPIRES_KEY, auth.expiresAtUtc);
    localStorage.setItem(USER_KEY, JSON.stringify(auth.user));
  },

  /** بعد تغيير كلمة المرور السيرفر بيرجّع توكن جديد */
  saveToken(token: string, expiresAtUtc: string) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(EXPIRES_KEY, expiresAtUtc);
  },

  saveUser(user: IUser) {
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },

  /** بيرجع التوكن لو لسه صالح، ولو انتهى بيمسح كل حاجة */
  getToken(): string | null {
    const token = localStorage.getItem(TOKEN_KEY);
    const expiresAt = localStorage.getItem(EXPIRES_KEY);
    if (!token || !expiresAt) return null;

    // السيرفر بيبعت الوقت UTC من غير Z أحياناً، فنضيفها عشان المتصفح يفهمه صح
    const iso = /Z|[+-]\d{2}:\d{2}$/.test(expiresAt) ? expiresAt : `${expiresAt}Z`;
    if (new Date(iso).getTime() <= Date.now()) {
      authStorage.clear();
      return null;
    }
    return token;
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
    localStorage.removeItem(USER_KEY);
  },
};

export default authStorage;
