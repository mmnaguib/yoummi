import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import { IAuthResponse } from "../interfaces/Auth";
import authStorage from "../Utils/authStorage";

// تقدر تغيره من ملف .env.local:  REACT_APP_API_URL=https://localhost:7241/api/
const baseUrl = process.env.REACT_APP_API_URL ?? "https://youmii.doasp.net/api/";

const axiosInstance = axios.create({
  baseURL: baseUrl,
});

/** طلبات الدخول نفسها: مالهاش تجديد، و401 فيها معناها بيانات غلط */
const AUTH_FREE = ["auth/login", "auth/register", "auth/refresh", "auth/logout"];
const isAuthFree = (url?: string) => !!url && AUTH_FREE.some((p) => url.toLowerCase().includes(p));

// ================== تجديد الجلسة ==================

/** طلب تجديد واحد في نفس الوقت، وكل الطلبات التانية بتستناه */
let refreshing: Promise<string | null> | null = null;

/** بنبلّغ AuthContext لما المستخدم يتحدّث أو الجلسة تخلص */
export const AUTH_EVENT = "auth:changed";

async function doRefresh(): Promise<string | null> {
  const used = authStorage.getRefreshToken();
  if (!used) return null;

  try {
    // axios عادي (مش الـ instance) عشان مانلفّش في الـ interceptors
    const res = await axios.post<IAuthResponse>(`${baseUrl}auth/refresh`, { refreshToken: used });
    authStorage.save(res.data);
    window.dispatchEvent(new CustomEvent(AUTH_EVENT, { detail: res.data.user }));
    return res.data.token;
  } catch (err) {
    // لو تاب تاني جدد في نفس اللحظة، التوكن اللي في التخزين اتغير: نستخدم الجديد
    const current = authStorage.getRefreshToken();
    if (current && current !== used) return authStorage.getToken() ?? authStorage.getRawToken();

    // السيرفر قال لأ (انتهت/اتلغت). لو مفيش نت أو السيرفر واقع، مانطلّعوش.
    if (axios.isAxiosError(err) && (err.response?.status === 401 || err.response?.status === 400)) {
      return null;
    }
    throw err;
  }
}

export function refreshSession(): Promise<string | null> {
  if (!refreshing) {
    refreshing = doRefresh().finally(() => {
      refreshing = null;
    });
  }
  return refreshing;
}

function sessionExpired() {
  authStorage.clear();
  window.dispatchEvent(new CustomEvent(AUTH_EVENT, { detail: null }));
  if (window.location.pathname !== "/login") {
    window.location.href = "/login";
  }
}

// نحط التوكن في كل request، ولو خلص نجدده الأول
axiosInstance.interceptors.request.use(async (config) => {
  if (isAuthFree(config.url)) return config;

  let token = authStorage.getToken();
  if (!token && authStorage.getRefreshToken()) {
    try {
      token = await refreshSession();
    } catch {
      // مفيش نت: نبعت القديم ونسيب السيرفر يقرر
      token = authStorage.getRawToken();
    }
  }
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// لو السيرفر رجّع 401 نجرب نجدد مرة واحدة ونعيد الطلب، ولو فشل نطلّعه لصفحة الدخول
axiosInstance.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as (InternalAxiosRequestConfig & { _retried?: boolean }) | undefined;

    if (error.response?.status !== 401 || !original || isAuthFree(original.url)) {
      return Promise.reject(error);
    }

    if (!original._retried && authStorage.getRefreshToken()) {
      original._retried = true;
      try {
        const token = await refreshSession();
        if (token) {
          original.headers.Authorization = `Bearer ${token}`;
          return axiosInstance(original);
        }
      } catch {
        return Promise.reject(error); // مشكلة شبكة: مانطلّعوش
      }
    }

    sessionExpired();
    return Promise.reject(error);
  },
);

export default axiosInstance;
