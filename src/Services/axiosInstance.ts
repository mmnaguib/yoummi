import axios from "axios";
import authStorage from "../Utils/authStorage";

// تقدر تغيره من ملف .env.local:  REACT_APP_API_URL=https://localhost:7241/api/
const baseUrl = process.env.REACT_APP_API_URL ?? "https://youmii.doasp.net/api/";

const axiosInstance = axios.create({
  baseURL: baseUrl,
});

// نحط التوكن في كل request
axiosInstance.interceptors.request.use((config) => {
  const token = authStorage.getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// لو السيرفر رجّع 401 (التوكن انتهى أو الحساب اتوقف) نطلّع المستخدم لصفحة الدخول
// ما عدا طلب الدخول نفسه، لأن 401 هناك معناها إن الباسورد غلط
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const isLoginRequest = error.config?.url?.toLowerCase().includes("auth/login");
    if (error.response?.status === 401 && !isLoginRequest) {
      authStorage.clear();
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  },
);

export default axiosInstance;
