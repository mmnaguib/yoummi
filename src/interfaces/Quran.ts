import { DateOnly } from "./Habit";

export type QuranLogType = "Reading" | "Memorization" | "Revision";

export interface QuranSurahDto {
  number: number;
  name: string;
  englishName: string;
  ayahCount: number;
  isMeccan: boolean;
  startPage: number;
  endPage: number;
  startJuz: number;
}

export interface QuranJuzDto {
  juz: number;
  page: number;
  surah: number;
  ayah: number;
}

export interface QuranProgressDto {
  lastPage: number;
  dailyGoalPages: number;
  totalPages: number;
  todayPages: number;
  updatedAt: string;
}

export interface UpdateQuranProgressDto {
  lastPage?: number;
  dailyGoalPages?: number;
}

export interface QuranLogInputDto {
  date: DateOnly;
  type: QuranLogType;
  fromPage: number;
  toPage: number;
  notes?: string | null;
  /** نحرّك العلامة لبعد آخر صفحة (الافتراضي في السيرفر: آه للقراءة) */
  updateBookmark?: boolean | null;
}

export interface QuranLogDto {
  id: number;
  date: DateOnly;
  type: QuranLogType;
  fromPage: number;
  toPage: number;
  pages: number;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface QuranDayDto {
  date: DateOnly;
  totalPages: number;
  dailyGoalPages: number;
  logs: QuranLogDto[];
}

export interface QuranRangeDto {
  from: DateOnly;
  to: DateOnly;
  dailyGoalPages: number;
  totalPages: number;
  days: { date: DateOnly; pages: number }[];
}

// ============ نص الصفحة (من alquran.cloud) ============

export interface QuranAyah {
  /** رقم الآية في المصحف كله */
  number: number;
  text: string;
  numberInSurah: number;
  juz: number;
  page: number;
  hizbQuarter: number;
  sajda: boolean | { id: number; recommended: boolean; obligatory: boolean };
  surah: {
    number: number;
    name: string;
    englishName: string;
    numberOfAyahs: number;
    revelationType: string;
  };
}

export interface QuranPageText {
  page: number;
  ayahs: QuranAyah[];
}
