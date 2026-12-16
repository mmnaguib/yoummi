import { AzkarCategory } from "../interfaces/Azkar";
import { PrayerLogStatus, PrayerSlot, PrayerType } from "../interfaces/Prayer";
import { IUserSettings } from "../interfaces/Settings";
import { getPrayerDay, PrayerKey } from "./prayerTimes";

// ============ الصلاة ============

export const PRAYER_TYPE_OPTIONS: { value: PrayerType; label: string }[] = [
  { value: "Fard", label: "فرض" },
  { value: "Sunnah", label: "سنة مؤكدة" },
  { value: "Nafl", label: "نافلة" },
];

export const PRAYER_SLOT_OPTIONS: { value: PrayerSlot; label: string; icon: string }[] = [
  { value: "Fajr", label: "الفجر", icon: "🌄" },
  { value: "Sunrise", label: "الضحى", icon: "🌅" },
  { value: "Dhuhr", label: "الظهر", icon: "☀️" },
  { value: "Asr", label: "العصر", icon: "🌤️" },
  { value: "Maghrib", label: "المغرب", icon: "🌇" },
  { value: "Isha", label: "العشاء", icon: "🌙" },
  { value: "Night", label: "الليل", icon: "✨" },
];

export const PRAYER_STATUS_OPTIONS: { value: PrayerLogStatus; label: string; short: string }[] = [
  { value: "OnTime", label: "صليتها في وقتها", short: "في وقتها" },
  { value: "Late", label: "صليتها متأخر", short: "متأخر" },
  { value: "Qada", label: "صليتها قضاء", short: "قضاء" },
  { value: "Missed", label: "فاتتني", short: "فاتتني" },
];

export const prayerTypeLabel = (t: PrayerType) => PRAYER_TYPE_OPTIONS.find((o) => o.value === t)?.label ?? t;
export const prayerStatusLabel = (s: PrayerLogStatus) =>
  PRAYER_STATUS_OPTIONS.find((o) => o.value === s)?.short ?? s;
export const slotIcon = (s: PrayerSlot) => PRAYER_SLOT_OPTIONS.find((o) => o.value === s)?.icon ?? "🕌";

/** ربط الـ slot بمفتاح مواقيت الصلاة (adhan) */
export const SLOT_TO_TIME_KEY: Partial<Record<PrayerSlot, PrayerKey>> = {
  Fajr: "fajr",
  Sunrise: "sunrise",
  Dhuhr: "dhuhr",
  Asr: "asr",
  Maghrib: "maghrib",
  Isha: "isha",
};

// ============ الأذكار ============

export const AZKAR_CATEGORY_OPTIONS: { value: AzkarCategory; label: string; icon: string }[] = [
  { value: "Morning", label: "أذكار الصباح", icon: "🌅" },
  { value: "Evening", label: "أذكار المساء", icon: "🌇" },
  { value: "AfterPrayer", label: "بعد الصلاة", icon: "🕌" },
  { value: "Sleep", label: "أذكار النوم", icon: "🌙" },
  { value: "WakeUp", label: "الاستيقاظ", icon: "☀️" },
  { value: "Tasbeeh", label: "تسبيح", icon: "📿" },
  { value: "General", label: "أذكار متنوعة", icon: "🤲" },
  { value: "Custom", label: "أذكاري الخاصة", icon: "⭐" },
];

/** التصنيفات اللي السوبر أدمن يقدر يضيف فيها (الخاصة للمستخدمين بس) */
export const ADMIN_AZKAR_CATEGORIES = AZKAR_CATEGORY_OPTIONS.filter((c) => c.value !== "Custom");

export const azkarCategoryLabel = (c: AzkarCategory) =>
  AZKAR_CATEGORY_OPTIONS.find((o) => o.value === c)?.label ?? c;
export const azkarCategoryIcon = (c: AzkarCategory) =>
  AZKAR_CATEGORY_OPTIONS.find((o) => o.value === c)?.icon ?? "📿";

/** الساعة الحالية في المنطقة الزمنية بتاعة المستخدم */
function hourInZone(timeZone: string, now: Date) {
  try {
    const h = new Intl.DateTimeFormat("en-US", { timeZone, hour: "numeric", hour12: false }).format(now);
    return Number(h) % 24;
  } catch {
    return now.getHours();
  }
}

/**
 * أذكار الوقت الحالي:
 * - من الفجر للعصر: الصباح
 * - من العصر للعشاء: المساء
 * - بعد العشاء وقبل الفجر: النوم
 * لو الموقع مش متحدد بنستخدم الساعة تقريباً.
 */
export function currentAzkarCategory(settings: IUserSettings, now = new Date()): AzkarCategory {
  const day = getPrayerDay(settings, now);
  if (day) {
    const t = (key: PrayerKey) => day.times.find((p) => p.key === key)!.time.getTime();
    const ms = now.getTime();
    if (ms >= t("fajr") && ms < t("asr")) return "Morning";
    if (ms >= t("asr") && ms < t("isha")) return "Evening";
    return "Sleep";
  }

  const hour = hourInZone(settings.timeZone, now);
  if (hour >= 4 && hour < 15) return "Morning";
  if (hour >= 15 && hour < 20) return "Evening";
  return "Sleep";
}

/** أرقام جاهزة للسبحة */
export const TASBEEH_TARGETS = [33, 100, 1000];
