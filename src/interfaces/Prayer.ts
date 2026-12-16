import { DateOnly } from "./Habit";

export type PrayerType = "Fard" | "Sunnah" | "Nafl";

/** الوقت اللي الصلاة تابعة له (Sunrise = الضحى، Night = قيام الليل والوتر) */
export type PrayerSlot = "Fajr" | "Sunrise" | "Dhuhr" | "Asr" | "Maghrib" | "Isha" | "Night";

export type PrayerLogStatus = "OnTime" | "Late" | "Qada" | "Missed";

// ============ PrayerItems ============

export interface PrayerItemDto {
  id: number;
  name: string;
  type: PrayerType;
  slot: PrayerSlot;
  rakaat: number;
  description: string | null;
  sortNumber: number;
  /** من البيانات الثابتة (مايتعدلش) */
  isFixed: boolean;
  createdAt: string;
}

/** إضافة صلاة (سوبر أدمن) */
export interface CreatePrayerItemDto {
  name: string;
  type: PrayerType;
  slot: PrayerSlot;
  rakaat: number;
  description?: string | null;
  sortNumber?: number;
}

// ============ PrayerLogs ============

export interface CreatePrayerLogDto {
  prayerItemId: number;
  date: DateOnly;
  status: PrayerLogStatus;
  inJamaah: boolean;
  notes?: string | null;
}

/** تعديل التسجيل (الصلاة واليوم مايتغيروش) */
export interface UpdatePrayerLogDto {
  status: PrayerLogStatus;
  inJamaah: boolean;
  notes?: string | null;
}

export interface PrayerLogDto {
  id: number;
  prayerItemId: number;
  date: DateOnly;
  status: PrayerLogStatus;
  inJamaah: boolean;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PrayerDayItemDto {
  prayer: PrayerItemDto;
  log: PrayerLogDto | null;
}

export interface PrayerDayDto {
  date: DateOnly;
  fardTotal: number;
  fardDone: number;
  fardInJamaah: number;
  sunnahDone: number;
  items: PrayerDayItemDto[];
}

export interface PrayerRangeDayDto {
  date: DateOnly;
  fardDone: number;
  fardOnTime: number;
  fardInJamaah: number;
  sunnahDone: number;
}

export interface PrayerRangeDto {
  from: DateOnly;
  to: DateOnly;
  fardTotal: number;
  days: PrayerRangeDayDto[];
}
