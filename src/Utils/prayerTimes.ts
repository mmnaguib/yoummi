import { CalculationMethod, Coordinates, Madhab, PrayerTimes, Qibla } from "adhan";
import { IUserSettings } from "../interfaces/Settings";
import { todayInZone } from "./formatters";

export type PrayerKey = "fajr" | "sunrise" | "dhuhr" | "asr" | "maghrib" | "isha";

export const PRAYER_LABELS: Record<PrayerKey, string> = {
  fajr: "الفجر",
  sunrise: "الشروق",
  dhuhr: "الظهر",
  asr: "العصر",
  maghrib: "المغرب",
  isha: "العشاء",
};

export const PRAYER_ICONS: Record<PrayerKey, string> = {
  fajr: "🌄",
  sunrise: "🌅",
  dhuhr: "☀️",
  asr: "🌤️",
  maghrib: "🌇",
  isha: "🌙",
};

const ORDER: PrayerKey[] = ["fajr", "sunrise", "dhuhr", "asr", "maghrib", "isha"];
/** الشروق مش صلاة، فمش بنعدّه "الصلاة الجاية" */
const PRAYERS: PrayerKey[] = ["fajr", "dhuhr", "asr", "maghrib", "isha"];

export interface IPrayerTime {
  key: PrayerKey;
  label: string;
  time: Date;
}

export interface IPrayerDay {
  times: IPrayerTime[];
  /** الصلاة الجاية (لو بعد العشاء بتبقى فجر بكرة) */
  next: IPrayerTime & { tomorrow: boolean };
  /** الصلاة اللي وقتها دخل دلوقتي (null قبل الفجر) */
  current: PrayerKey | null;
  /** اتجاه القبلة بالدرجات من الشمال */
  qibla: number;
}

function calculate(settings: IUserSettings, day: Date) {
  const coords = new Coordinates(settings.latitude!, settings.longitude!);
  const params = CalculationMethod[settings.calculationMethod]();
  params.madhab = settings.asrMethod === "Hanafi" ? Madhab.Hanafi : Madhab.Shafi;
  return { coords, times: new PrayerTimes(coords, day, params) };
}

/**
 * مواقيت الصلاة لليوم (حسب المنطقة الزمنية بتاعة المستخدم).
 * بترجع null لو الموقع (خط الطول والعرض) مش متحدد.
 */
export function getPrayerDay(settings: IUserSettings, now = new Date()): IPrayerDay | null {
  if (settings.latitude == null || settings.longitude == null) return null;

  try {
    // adhan بتاخد اليوم/الشهر/السنة من الـ Date، فبنديها "النهارده" في منطقة المستخدم
    const today = todayInZone(settings.timeZone, now);
    const { coords, times: pt } = calculate(settings, today);

    const times = ORDER.map((key) => ({ key, label: PRAYER_LABELS[key], time: pt[key] }));

    let next: IPrayerDay["next"];
    const upcoming = PRAYERS.find((key) => pt[key].getTime() > now.getTime());
    if (upcoming) {
      next = { key: upcoming, label: PRAYER_LABELS[upcoming], time: pt[upcoming], tomorrow: false };
    } else {
      // بعد العشاء: الجاية فجر بكرة
      const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
      const fajr = calculate(settings, tomorrow).times.fajr;
      next = { key: "fajr", label: PRAYER_LABELS.fajr, time: fajr, tomorrow: true };
    }

    const passed = PRAYERS.filter((key) => pt[key].getTime() <= now.getTime());
    const current = passed.length ? passed[passed.length - 1] : null;

    return { times, next, current, qibla: Qibla(coords) };
  } catch {
    return null;
  }
}

/** المتبقي بالساعات والدقايق والثواني */
export function splitDuration(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return {
    hours: Math.floor(total / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  };
}
