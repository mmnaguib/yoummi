import {
  AsrMethod,
  CalendarDisplay,
  DateFormatStyle,
  NumeralSystem,
  PrayerCalculationMethod,
  WeekStart,
} from "../interfaces/Settings";

// ============ طرق حساب مواقيت الصلاة ============

export const CALCULATION_METHODS: { value: PrayerCalculationMethod; label: string; hint: string }[] = [
  { value: "Egyptian", label: "الهيئة المصرية العامة للمساحة", hint: "مصر والسودان وليبيا" },
  { value: "UmmAlQura", label: "أم القرى - مكة المكرمة", hint: "السعودية" },
  { value: "MuslimWorldLeague", label: "رابطة العالم الإسلامي", hint: "أوروبا وأغلب الدول" },
  { value: "Dubai", label: "دبي", hint: "الإمارات" },
  { value: "Kuwait", label: "الكويت", hint: "الكويت" },
  { value: "Qatar", label: "قطر", hint: "قطر" },
  { value: "Karachi", label: "جامعة العلوم الإسلامية - كراتشي", hint: "باكستان والهند وبنجلاديش" },
  { value: "NorthAmerica", label: "الجمعية الإسلامية لأمريكا الشمالية (ISNA)", hint: "أمريكا وكندا" },
  { value: "MoonsightingCommittee", label: "لجنة رؤية الهلال", hint: "بريطانيا وأمريكا" },
  { value: "Turkey", label: "رئاسة الشؤون الدينية التركية", hint: "تركيا" },
  { value: "Singapore", label: "سنغافورة", hint: "ماليزيا وإندونيسيا وسنغافورة" },
  { value: "Tehran", label: "معهد الجيوفيزياء - طهران", hint: "إيران" },
];

export const ASR_METHODS: { value: AsrMethod; label: string; hint: string }[] = [
  { value: "Standard", label: "الجمهور", hint: "شافعي، مالكي، حنبلي" },
  { value: "Hanafi", label: "الحنفي", hint: "العصر بيتأخر شوية" },
];

// ============ اللغة والمنطقة ============

export const DATE_FORMATS: { value: DateFormatStyle; label: string }[] = [
  { value: "Long", label: "طويل" },
  { value: "Short", label: "مختصر" },
  { value: "Iso", label: "سنة-شهر-يوم" },
];

export const WEEK_STARTS: { value: WeekStart; label: string }[] = [
  { value: "Saturday", label: "السبت" },
  { value: "Sunday", label: "الأحد" },
  { value: "Monday", label: "الاثنين" },
];

export const CALENDARS: { value: CalendarDisplay; label: string }[] = [
  { value: "Gregorian", label: "ميلادي" },
  { value: "Hijri", label: "هجري" },
  { value: "Both", label: "الاتنين" },
];

export const NUMERALS: { value: NumeralSystem; label: string }[] = [
  { value: "Arabic", label: "٠١٢٣" },
  { value: "Latin", label: "0123" },
];

// المناطق الزمنية: لو المتصفح بيدعم القائمة الكاملة بنستخدمها
const COMMON_TIME_ZONES = [
  "Africa/Cairo",
  "Asia/Riyadh",
  "Asia/Dubai",
  "Asia/Kuwait",
  "Asia/Qatar",
  "Asia/Bahrain",
  "Asia/Muscat",
  "Asia/Amman",
  "Asia/Hebron",
  "Asia/Gaza",
  "Asia/Beirut",
  "Asia/Damascus",
  "Asia/Baghdad",
  "Asia/Aden",
  "Africa/Khartoum",
  "Africa/Tripoli",
  "Africa/Tunis",
  "Africa/Algiers",
  "Africa/Casablanca",
  "Europe/Istanbul",
  "Europe/London",
  "Europe/Paris",
  "Europe/Berlin",
  "America/New_York",
  "America/Chicago",
  "America/Los_Angeles",
  "America/Toronto",
  "Asia/Karachi",
  "Asia/Kuala_Lumpur",
  "Asia/Jakarta",
  "UTC",
];

export function getTimeZones(current?: string): string[] {
  let zones = COMMON_TIME_ZONES;
  try {
    const supported = (Intl as unknown as { supportedValuesOf?: (key: string) => string[] }).supportedValuesOf;
    if (supported) zones = supported("timeZone");
  } catch {
    /* متصفح قديم */
  }
  return current && !zones.includes(current) ? [current, ...zones] : zones;
}

/** "Africa/Cairo" ← "القاهرة (GMT+2)" تقريباً: بنعرض الإزاحة الحالية جنب الاسم */
export function timeZoneLabel(zone: string) {
  try {
    const offset = new Intl.DateTimeFormat("en-US", { timeZone: zone, timeZoneName: "shortOffset" })
      .formatToParts(new Date())
      .find((p) => p.type === "timeZoneName")?.value;
    return offset ? `${zone.replace(/_/g, " ")} (${offset})` : zone;
  } catch {
    return zone;
  }
}

// ============ الدول والمدن (للصلاة) ============

export interface ICity {
  name: string;
  lat: number;
  lng: number;
  timeZone?: string; // لو مختلفة عن الدولة
}

export interface ICountry {
  code: string;
  name: string;
  method: PrayerCalculationMethod;
  timeZone: string;
  cities: ICity[];
}

const c = (name: string, lat: number, lng: number, timeZone?: string): ICity => ({ name, lat, lng, timeZone });

export const COUNTRIES: ICountry[] = [
  {
    code: "EG",
    name: "مصر",
    method: "Egyptian",
    timeZone: "Africa/Cairo",
    cities: [
      c("القاهرة", 30.0444, 31.2357),
      c("الجيزة", 30.0131, 31.2089),
      c("الإسكندرية", 31.2001, 29.9187),
      c("المنصورة", 31.0409, 31.3785),
      c("طنطا", 30.7865, 31.0004),
      c("الزقازيق", 30.5877, 31.502),
      c("بنها", 30.4659, 31.1848),
      c("شبين الكوم", 30.5526, 31.0126),
      c("دمنهور", 31.0341, 30.4682),
      c("كفر الشيخ", 31.1107, 30.9388),
      c("دمياط", 31.4165, 31.8133),
      c("بورسعيد", 31.2653, 32.3019),
      c("الإسماعيلية", 30.5965, 32.2715),
      c("السويس", 29.9668, 32.5498),
      c("الفيوم", 29.3084, 30.8428),
      c("بني سويف", 29.0661, 31.0994),
      c("المنيا", 28.1099, 30.7503),
      c("أسيوط", 27.1783, 31.1859),
      c("سوهاج", 26.5591, 31.6957),
      c("قنا", 26.1551, 32.716),
      c("الأقصر", 25.6872, 32.6396),
      c("أسوان", 24.0889, 32.8998),
      c("الغردقة", 27.2579, 33.8116),
      c("شرم الشيخ", 27.9158, 34.33),
      c("مرسى مطروح", 31.3543, 27.2373),
    ],
  },
  {
    code: "SA",
    name: "السعودية",
    method: "UmmAlQura",
    timeZone: "Asia/Riyadh",
    cities: [
      c("مكة المكرمة", 21.3891, 39.8579),
      c("المدينة المنورة", 24.5247, 39.5692),
      c("الرياض", 24.7136, 46.6753),
      c("جدة", 21.4858, 39.1925),
      c("الدمام", 26.4207, 50.0888),
      c("الطائف", 21.2703, 40.4158),
      c("أبها", 18.2164, 42.5053),
      c("تبوك", 28.3835, 36.5662),
    ],
  },
  {
    code: "AE",
    name: "الإمارات",
    method: "Dubai",
    timeZone: "Asia/Dubai",
    cities: [c("دبي", 25.2048, 55.2708), c("أبوظبي", 24.4539, 54.3773), c("الشارقة", 25.3463, 55.4209), c("العين", 24.2075, 55.7447)],
  },
  { code: "KW", name: "الكويت", method: "Kuwait", timeZone: "Asia/Kuwait", cities: [c("مدينة الكويت", 29.3759, 47.9774)] },
  { code: "QA", name: "قطر", method: "Qatar", timeZone: "Asia/Qatar", cities: [c("الدوحة", 25.2854, 51.531)] },
  { code: "BH", name: "البحرين", method: "UmmAlQura", timeZone: "Asia/Bahrain", cities: [c("المنامة", 26.2285, 50.586)] },
  { code: "OM", name: "عُمان", method: "MuslimWorldLeague", timeZone: "Asia/Muscat", cities: [c("مسقط", 23.588, 58.3829)] },
  {
    code: "JO",
    name: "الأردن",
    method: "MuslimWorldLeague",
    timeZone: "Asia/Amman",
    cities: [c("عمّان", 31.9454, 35.9284), c("إربد", 32.5556, 35.85), c("الزرقاء", 32.0728, 36.088)],
  },
  {
    code: "PS",
    name: "فلسطين",
    method: "MuslimWorldLeague",
    timeZone: "Asia/Hebron",
    cities: [
      c("القدس", 31.7683, 35.2137),
      c("غزة", 31.5017, 34.4668, "Asia/Gaza"),
      c("رام الله", 31.9038, 35.2034),
      c("نابلس", 32.2211, 35.2544),
      c("الخليل", 31.5326, 35.0998),
    ],
  },
  {
    code: "LB",
    name: "لبنان",
    method: "MuslimWorldLeague",
    timeZone: "Asia/Beirut",
    cities: [c("بيروت", 33.8938, 35.5018), c("طرابلس", 34.4367, 35.8497)],
  },
  {
    code: "SY",
    name: "سوريا",
    method: "MuslimWorldLeague",
    timeZone: "Asia/Damascus",
    cities: [c("دمشق", 33.5138, 36.2765), c("حلب", 36.2021, 37.1343), c("حمص", 34.7324, 36.7137)],
  },
  {
    code: "IQ",
    name: "العراق",
    method: "MuslimWorldLeague",
    timeZone: "Asia/Baghdad",
    cities: [c("بغداد", 33.3152, 44.3661), c("البصرة", 30.5085, 47.7804), c("الموصل", 36.34, 43.13), c("أربيل", 36.1911, 44.0091)],
  },
  {
    code: "YE",
    name: "اليمن",
    method: "UmmAlQura",
    timeZone: "Asia/Aden",
    cities: [c("صنعاء", 15.3694, 44.191), c("عدن", 12.7855, 45.0187)],
  },
  {
    code: "SD",
    name: "السودان",
    method: "Egyptian",
    timeZone: "Africa/Khartoum",
    cities: [c("الخرطوم", 15.5007, 32.5599), c("بورتسودان", 19.6158, 37.2164)],
  },
  {
    code: "LY",
    name: "ليبيا",
    method: "Egyptian",
    timeZone: "Africa/Tripoli",
    cities: [c("طرابلس", 32.8872, 13.1913), c("بنغازي", 32.1167, 20.0667)],
  },
  {
    code: "TN",
    name: "تونس",
    method: "MuslimWorldLeague",
    timeZone: "Africa/Tunis",
    cities: [c("تونس", 36.8065, 10.1815), c("صفاقس", 34.7406, 10.7603)],
  },
  {
    code: "DZ",
    name: "الجزائر",
    method: "MuslimWorldLeague",
    timeZone: "Africa/Algiers",
    cities: [c("الجزائر", 36.7538, 3.0588), c("وهران", 35.6971, -0.6308)],
  },
  {
    code: "MA",
    name: "المغرب",
    method: "MuslimWorldLeague",
    timeZone: "Africa/Casablanca",
    cities: [c("الرباط", 34.0209, -6.8416), c("الدار البيضاء", 33.5731, -7.5898), c("مراكش", 31.6295, -7.9811), c("فاس", 34.0181, -5.0078)],
  },
  {
    code: "TR",
    name: "تركيا",
    method: "Turkey",
    timeZone: "Europe/Istanbul",
    cities: [c("إسطنبول", 41.0082, 28.9784), c("أنقرة", 39.9334, 32.8597)],
  },
  {
    code: "GB",
    name: "بريطانيا",
    method: "MoonsightingCommittee",
    timeZone: "Europe/London",
    cities: [c("لندن", 51.5074, -0.1278), c("مانشستر", 53.4808, -2.2426), c("برمنغهام", 52.4862, -1.8904)],
  },
  { code: "DE", name: "ألمانيا", method: "MuslimWorldLeague", timeZone: "Europe/Berlin", cities: [c("برلين", 52.52, 13.405)] },
  { code: "FR", name: "فرنسا", method: "MuslimWorldLeague", timeZone: "Europe/Paris", cities: [c("باريس", 48.8566, 2.3522)] },
  {
    code: "US",
    name: "أمريكا",
    method: "NorthAmerica",
    timeZone: "America/New_York",
    cities: [
      c("نيويورك", 40.7128, -74.006),
      c("شيكاغو", 41.8781, -87.6298, "America/Chicago"),
      c("لوس أنجلوس", 34.0522, -118.2437, "America/Los_Angeles"),
    ],
  },
  { code: "CA", name: "كندا", method: "NorthAmerica", timeZone: "America/Toronto", cities: [c("تورونتو", 43.6532, -79.3832)] },
  {
    code: "PK",
    name: "باكستان",
    method: "Karachi",
    timeZone: "Asia/Karachi",
    cities: [c("كراتشي", 24.8607, 67.0011), c("لاهور", 31.5204, 74.3587)],
  },
  { code: "MY", name: "ماليزيا", method: "Singapore", timeZone: "Asia/Kuala_Lumpur", cities: [c("كوالالمبور", 3.139, 101.6869)] },
  { code: "ID", name: "إندونيسيا", method: "Singapore", timeZone: "Asia/Jakarta", cities: [c("جاكرتا", -6.2088, 106.8456)] },
];

export const findCountry = (code: string | null) => COUNTRIES.find((x) => x.code === code) ?? null;
