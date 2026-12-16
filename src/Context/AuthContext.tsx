import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { ILogin, IRegister, IUser, Role } from "../interfaces/Auth";
import AuthServices from "../Services/AuthServices";
import authStorage from "../Utils/authStorage";
import { detachPushOnLogout } from "../pwa/push";

interface AuthContextValue {
  user: IUser | null;
  isAuthenticated: boolean;
  login: (data: ILogin) => Promise<IUser>;
  register: (data: IRegister) => Promise<IUser>;
  logout: () => Promise<void>;
  hasRole: (...roles: Role[]) => boolean;
  /** نحدّث بيانات المستخدم بعد تعديل البروفايل أو الصورة */
  updateUser: (user: IUser) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  // نقرأ المستخدم المحفوظ فوراً عشان الصفحة ما تعملش redirect غلط وقت التحميل
  const [user, setUser] = useState<IUser | null>(() =>
    authStorage.getToken() ? authStorage.getUser() : null,
  );

  // نحدّث بيانات المستخدم من السيرفر مرة عند فتح الموقع
  // (لو التوكن مش صالح، الـ interceptor هيطلّعه لصفحة الدخول)
  useEffect(() => {
    if (!authStorage.getToken()) return;
    AuthServices.me()
      .then((fresh) => {
        authStorage.saveUser(fresh);
        setUser(fresh);
      })
      .catch(() => {
        /* الـ interceptor بيتعامل مع 401 */
      });
  }, []);

  const login = useCallback(async (data: ILogin) => {
    const auth = await AuthServices.login(data);
    authStorage.save(auth);
    setUser(auth.user);
    return auth.user;
  }, []);

  const register = useCallback(
    async (data: IRegister) => {
      await AuthServices.register(data);
      // بعد التسجيل ندخّله على طول بدل ما يكتب البيانات تاني
      return login({ email: data.email, password: data.password });
    },
    [login],
  );

  const logout = useCallback(async () => {
    // الجهاز ده ميستقبلش إشعارات الحساب بعد الخروج
    await detachPushOnLogout();
    try {
      await AuthServices.logout();
    } catch {
      /* حتى لو السيرفر فشل، نطلّعه محلياً */
    }
    authStorage.clear();
    setUser(null);
  }, []);

  const hasRole = useCallback(
    (...roles: Role[]) => !!user && roles.some((r) => user.roles.includes(r)),
    [user],
  );

  const updateUser = useCallback((fresh: IUser) => {
    authStorage.saveUser(fresh);
    setUser(fresh);
  }, []);

  const value = useMemo(
    () => ({ user, isAuthenticated: !!user, login, register, logout, hasRole, updateUser }),
    [user, login, register, logout, hasRole, updateUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth لازم يتستخدم جوه AuthProvider");
  return context;
};
