import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";
import {
  DEFAULT_SETTINGS,
  deviceTimeZone,
  IUserSettings,
  IUserSettingsResponse,
  StartPage,
} from "../interfaces/Settings";
import SettingsServices from "../Services/SettingsServices";
import { getErrorMessage } from "../Utils/apiError";
import authStorage from "../Utils/authStorage";
import { createFormatter, Formatter } from "../Utils/formatters";
import { useAuth } from "./AuthContext";

/**
 * إعدادات المستخدم:
 * - المصدر الأساسي هو السيرفر (جدول UserSettings) فبتتنقل مع المستخدم على أي جهاز.
 * - بنحتفظ بنسخة في localStorage لكل مستخدم، عشان الثيم يتطبق فوراً من غير ما الصفحة "ترمش".
 * - أي تغيير بيتطبق على طول، وبيتحفظ على السيرفر بعد ثانية تقريباً من آخر تعديل.
 */

export type SaveStatus = "idle" | "saving" | "saved" | "error";

const SAVE_DELAY_MS = 700;
const cacheKey = (userId: string) => `siteSettings:${userId}`;

function readCache(userId: string): IUserSettings | null {
  try {
    const raw = localStorage.getItem(cacheKey(userId));
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : null;
  } catch {
    return null;
  }
}

function writeCache(userId: string, settings: IUserSettings) {
  try {
    localStorage.setItem(cacheKey(userId), JSON.stringify(settings));
  } catch {
    /* التخزين مش متاح */
  }
}

/** بنشيل الحقول اللي مش إعدادات (isDefault, updatedAt) */
function pickSettings(res: IUserSettingsResponse): IUserSettings {
  const settings: Partial<IUserSettingsResponse> = { ...res };
  delete settings.isDefault;
  delete settings.updatedAt;
  const clean = { ...DEFAULT_SETTINGS, ...settings } as IUserSettings;
  // مستخدم جديد لسه ما حفظش: نبدأ بالمنطقة الزمنية بتاعة جهازه
  return res.isDefault ? { ...clean, timeZone: deviceTimeZone() } : clean;
}

/** صفحة البداية للمستخدم الحالي (بنستخدمها في الـ redirects من غير hook) */
export function getStartPage(): StartPage {
  const user = authStorage.getUser();
  return (user && readCache(user.id)?.startPage) || "/dashboard";
}

const ZOOM = { Small: "0.92", Normal: "1", Large: "1.1" } as const;

interface SettingsContextValue {
  settings: IUserSettings;
  updateSettings: (patch: Partial<IUserSettings>) => void;
  resetSettings: () => Promise<void>;
  saveStatus: SaveStatus;
  /** تنسيق التواريخ والأوقات والأرقام حسب الإعدادات */
  format: Formatter;
}

const SettingsContext = createContext<SettingsContextValue | undefined>(undefined);

export const SettingsProvider = ({ children }: { children: React.ReactNode }) => {
  const { user } = useAuth();
  const userId = user?.id ?? null;

  const [settings, setSettings] = useState<IUserSettings>(
    () => (userId && readCache(userId)) || DEFAULT_SETTINGS,
  );
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");

  const latest = useRef(settings);
  const saveTimer = useRef<number | undefined>(undefined);
  const editedSinceLoad = useRef(false);

  const apply = useCallback(
    (next: IUserSettings) => {
      latest.current = next;
      setSettings(next);
      if (userId) writeCache(userId, next);
    },
    [userId],
  );

  // لما المستخدم يتغير (دخول/خروج) نجيب إعداداته من السيرفر
  useEffect(() => {
    window.clearTimeout(saveTimer.current);
    editedSinceLoad.current = false;
    setSaveStatus("idle");

    if (!userId) {
      latest.current = DEFAULT_SETTINGS;
      setSettings(DEFAULT_SETTINGS);
      return;
    }

    const cached = readCache(userId);
    const initial = cached ?? { ...DEFAULT_SETTINGS, timeZone: deviceTimeZone() };
    latest.current = initial;
    setSettings(initial);

    let cancelled = false;
    SettingsServices.get()
      .then((res) => {
        // لو المستخدم لحق يعدّل حاجة قبل ما الرد يوصل، تعديله هو اللي يكسب
        if (cancelled || editedSinceLoad.current) return;
        const fresh = pickSettings(res);
        latest.current = fresh;
        setSettings(fresh);
        writeCache(userId, fresh);
      })
      .catch(() => {
        /* نكمل بالنسخة المحفوظة على الجهاز */
      });

    return () => {
      cancelled = true;
      window.clearTimeout(saveTimer.current);
    };
  }, [userId]);

  // نطبّق المظهر وحجم الخط وتقليل الحركة واللغة على <html>
  useEffect(() => {
    const root = document.documentElement;

    const applyTheme = () => {
      const dark =
        settings.theme === "Dark" ||
        (settings.theme === "System" && !!window.matchMedia?.("(prefers-color-scheme: dark)").matches);
      root.dataset.theme = dark ? "dark" : "light";
    };
    applyTheme();

    root.style.setProperty("--app-zoom", ZOOM[settings.fontScale] ?? "1");
    root.classList.toggle("reduce-motion", settings.reduceMotion);
    root.lang = settings.language === "En" ? "en" : "ar";

    if (settings.theme !== "System" || !window.matchMedia) return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", applyTheme);
    return () => media.removeEventListener("change", applyTheme);
  }, [settings.theme, settings.fontScale, settings.reduceMotion, settings.language]);

  const updateSettings = useCallback(
    (patch: Partial<IUserSettings>) => {
      editedSinceLoad.current = true;
      apply({ ...latest.current, ...patch });

      if (!userId) return;
      setSaveStatus("saving");
      window.clearTimeout(saveTimer.current);
      saveTimer.current = window.setTimeout(async () => {
        try {
          await SettingsServices.save(latest.current);
          setSaveStatus("saved");
        } catch (err) {
          setSaveStatus("error");
          toast.error(getErrorMessage(err, "تعذر حفظ الإعدادات"));
        }
      }, SAVE_DELAY_MS);
    },
    [apply, userId],
  );

  const resetSettings = useCallback(async () => {
    window.clearTimeout(saveTimer.current);
    editedSinceLoad.current = true;
    try {
      const res = await SettingsServices.reset();
      apply(pickSettings(res));
      setSaveStatus("saved");
    } catch (err) {
      toast.error(getErrorMessage(err, "تعذر استرجاع الإعدادات"));
    }
  }, [apply]);

  const format = useMemo(() => createFormatter(settings), [settings]);

  const value = useMemo(
    () => ({ settings, updateSettings, resetSettings, saveStatus, format }),
    [settings, updateSettings, resetSettings, saveStatus, format],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
};

export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (!context) throw new Error("useSettings لازم يتستخدم جوه SettingsProvider");
  return context;
};

/** اختصار: تنسيق التواريخ والأوقات */
export const useFormatter = () => useSettings().format;
