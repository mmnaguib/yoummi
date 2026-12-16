import { IUserSettings, WeekStart } from "../interfaces/Settings";

/**
 * كل تنسيق التواريخ والأوقات والأرقام في الموقع بيعدّي من هنا،
 * عشان يحترم إعدادات المستخدم (اللغة، الأرقام، المنطقة الزمنية، 12/24، التقويم...).
 */

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const TIME_ONLY = /^(\d{1,2}):(\d{2})(?::\d{2})?$/;

export function localeFor(s: Pick<IUserSettings, "language" | "numerals">) {
  const base = s.language === "En" ? "en-GB" : "ar-EG";
  return `${base}-u-nu-${s.numerals === "Arabic" ? "arab" : "latn"}`;
}

/** السيرفر بيبعت UTC من غير Z أحياناً */
function parseServerDate(value: string) {
  const iso = /T/.test(value) && !/Z|[+-]\d{2}:\d{2}$/.test(value) ? `${value}Z` : value;
  return new Date(iso);
}

const addDays = (d: Date, days: number) => new Date(d.getTime() + days * 86_400_000);

/** التاريخ النهارده في منطقة زمنية معينة، كـ Date محلي (نفس اليوم/الشهر/السنة) */
export function todayInZone(timeZone: string, now = new Date()): Date {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(now);
    const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
    return new Date(get("year"), get("month") - 1, get("day"));
  } catch {
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }
}

export interface DateOptions {
  /** إظهار اسم اليوم (السبت...) */
  weekday?: boolean;
  /** تجاهل إعداد التقويم والعرض بالميلادي بس (زي تاريخ الميلاد) */
  gregorianOnly?: boolean;
}

export function createFormatter(s: IUserSettings) {
  const locale = localeFor(s);
  const hour12 = s.timeFormat === "H12";

  const formatOne = (d: Date, timeZone: string | undefined, calendar: "gregory" | "islamic-umalqura", weekday: boolean) => {
    const loc = `${locale}-ca-${calendar}`;
    try {
      if (s.dateFormat === "Iso") {
        const parts = new Intl.DateTimeFormat(loc, {
          timeZone,
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        }).formatToParts(d);
        const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
        const iso = `${get("year")}-${get("month")}-${get("day")}`;
        const day = weekday ? new Intl.DateTimeFormat(loc, { timeZone, weekday: "long" }).format(d) + " " : "";
        return `${day}⁦${iso}⁩`; // isolate عشان الترتيب مايتقلبش في RTL
      }

      return new Intl.DateTimeFormat(loc, {
        timeZone,
        ...(weekday ? { weekday: s.dateFormat === "Short" ? "short" : "long" } : {}),
        ...(s.dateFormat === "Short"
          ? { day: "2-digit", month: "2-digit", year: "numeric" }
          : { day: "numeric", month: "long", year: "numeric" }),
      }).format(d);
    } catch {
      return d.toDateString();
    }
  };

  /** تاريخ: Date أو "2026-12-12" أو "2026-12-12T10:00:00" */
  const date = (value: Date | string | null | undefined, opts: DateOptions = {}) => {
    if (!value) return "—";

    const dateOnly = typeof value === "string" && DATE_ONLY.test(value);
    const d = typeof value === "string" ? (dateOnly ? new Date(`${value}T00:00:00Z`) : parseServerDate(value)) : value;
    if (isNaN(d.getTime())) return "—";

    // التاريخ من غير وقت مالوش منطقة زمنية؛ وDate المحلي (زي النهارده) بنعرضه بمنطقة الجهاز
    const timeZone = dateOnly ? "UTC" : typeof value === "string" ? s.timeZone : undefined;
    const weekday = !!opts.weekday;

    const greg = () => formatOne(d, timeZone, "gregory", weekday);
    const hijri = (withWeekday: boolean) =>
      formatOne(addDays(d, s.hijriAdjustment), timeZone, "islamic-umalqura", withWeekday);

    if (opts.gregorianOnly || s.calendar === "Gregorian") return greg();
    if (s.calendar === "Hijri") return hijri(weekday);
    // كل تاريخ في isolate لوحده عشان الأرقام ماتلزقش في بعض في RTL
    return `\u2068${greg()}\u2069 | \u2068${hijri(false)}\u2069`;
  };

  /** وقت: Date (لحظة) أو "07:30" / "07:30:00" (وقت من اليوم) */
  const time = (value: Date | string | null | undefined) => {
    if (!value) return "—";

    let d: Date;
    let timeZone: string;
    if (typeof value === "string") {
      const m = TIME_ONLY.exec(value);
      if (!m) return value;
      d = new Date(Date.UTC(1970, 0, 1, Number(m[1]), Number(m[2])));
      timeZone = "UTC";
    } else {
      d = value;
      timeZone = s.timeZone;
    }

    try {
      return new Intl.DateTimeFormat(locale, {
        timeZone,
        hour: "numeric",
        minute: "2-digit",
        hourCycle: hour12 ? "h12" : "h23",
      }).format(d);
    } catch {
      return d.toTimeString().slice(0, 5);
    }
  };

  /** تاريخ ووقت للحظة معينة (آخر تسجيل دخول مثلاً) */
  const dateTime = (value: Date | string | null | undefined) => {
    if (!value) return "—";
    const d = typeof value === "string" ? parseServerDate(value) : value;
    if (isNaN(d.getTime())) return "—";
    // بنبعت ISO عشان التاريخ كمان يتحسب بالمنطقة الزمنية بتاعة المستخدم
    return `${date(d.toISOString())} - ${time(d)}`;
  };

  const number = (n: number, maxFractionDigits = 0) =>
    new Intl.NumberFormat(locale, { maximumFractionDigits: maxFractionDigits }).format(n);

  return {
    date,
    time,
    dateTime,
    number,
    locale,
    /** النهارده حسب المنطقة الزمنية بتاعة المستخدم */
    today: () => todayInZone(s.timeZone),
  };
}

export type Formatter = ReturnType<typeof createFormatter>;

/** ترتيب أيام الأسبوع حسب أول يوم في الإعدادات */
export function orderWeek<T extends { value: string }>(days: T[], start: WeekStart): T[] {
  const i = days.findIndex((d) => d.value === start);
  return i <= 0 ? days : [...days.slice(i), ...days.slice(0, i)];
}
