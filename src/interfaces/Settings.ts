// نفس أسماء الـ enums في السيرفر (Data/Models/UserSettings.cs)
export type ThemeMode = "Light" | "Dark" | "System";
export type FontScale = "Small" | "Normal" | "Large";
export type AppLanguage = "Ar" | "En";
export type DateFormatStyle = "Long" | "Short" | "Iso";
export type TimeFormat = "H12" | "H24";
export type WeekStart = "Saturday" | "Sunday" | "Monday";
export type CalendarDisplay = "Gregorian" | "Hijri" | "Both";
export type NumeralSystem = "Arabic" | "Latin";
export type StartPage = "/dashboard" | "/habits";
export type AsrMethod = "Standard" | "Hanafi";
export type PrayerCalculationMethod =
  | "Egyptian"
  | "MuslimWorldLeague"
  | "UmmAlQura"
  | "Karachi"
  | "NorthAmerica"
  | "Dubai"
  | "Kuwait"
  | "Qatar"
  | "Singapore"
  | "Turkey"
  | "Tehran"
  | "MoonsightingCommittee";

export interface IUserSettings {
  // المظهر
  theme: ThemeMode;
  fontScale: FontScale;
  reduceMotion: boolean;

  // اللغة والمنطقة
  language: AppLanguage;
  timeZone: string;
  dateFormat: DateFormatStyle;
  timeFormat: TimeFormat;
  weekStart: WeekStart;
  calendar: CalendarDisplay;
  numerals: NumeralSystem;
  hijriAdjustment: number; // من -2 لـ 2

  // عام
  startPage: StartPage;

  // الصلاة
  country: string | null; // كود ISO زي EG
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  calculationMethod: PrayerCalculationMethod;
  asrMethod: AsrMethod;
}

export interface IUserSettingsResponse extends IUserSettings {
  isDefault: boolean;
  updatedAt: string | null;
}

/** المنطقة الزمنية بتاعة الجهاز (للمستخدم الجديد) */
export const deviceTimeZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "Africa/Cairo";
  } catch {
    return "Africa/Cairo";
  }
};

export const DEFAULT_SETTINGS: IUserSettings = {
  theme: "Light",
  fontScale: "Normal",
  reduceMotion: false,
  language: "Ar",
  timeZone: "Africa/Cairo",
  dateFormat: "Long",
  timeFormat: "H12",
  weekStart: "Saturday",
  calendar: "Gregorian",
  numerals: "Arabic",
  hijriAdjustment: 0,
  startPage: "/dashboard",
  country: null,
  city: null,
  latitude: null,
  longitude: null,
  calculationMethod: "Egyptian",
  asrMethod: "Standard",
};
