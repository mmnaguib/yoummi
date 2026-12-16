import { DateOnly } from "./Habit";

export type AzkarCategory =
  | "Morning"
  | "Evening"
  | "AfterPrayer"
  | "Sleep"
  | "WakeUp"
  | "Tasbeeh"
  | "General"
  | "Custom";

// ============ AzkarItems ============

export interface AzkarItemDto {
  id: number;
  title: string | null;
  text: string;
  category: AzkarCategory;
  repeatCount: number;
  virtue: string | null;
  reference: string | null;
  sortNumber: number;
  /** ذكر خاص بالمستخدم الحالي */
  isMine: boolean;
  /** من البيانات الثابتة (مايتعدلش) */
  isFixed: boolean;
  createdAt: string;
}

/** ذكر عام (سوبر أدمن) */
export interface CreateAzkarItemDto {
  title?: string | null;
  text: string;
  category: AzkarCategory;
  repeatCount: number;
  virtue?: string | null;
  reference?: string | null;
  sortNumber?: number;
}

/** ذكر خاص بالمستخدم */
export interface CreateMyAzkarItemDto {
  title?: string | null;
  text: string;
  repeatCount: number;
}

// ============ AzkarLogs ============

export interface CreateAzkarLogDto {
  azkarItemId: number;
  date: DateOnly;
  count: number;
}

export interface CreateAzkarLogResponse {
  message: string;
  azkarItemId: number;
  date: DateOnly;
  added: number;
  total: number;
  isCompleted: boolean;
}

export interface AzkarDayItemDto {
  zikr: AzkarItemDto;
  count: number;
  isCompleted: boolean;
}

export interface AzkarDayDto {
  date: DateOnly;
  category: AzkarCategory | null;
  total: number;
  completed: number;
  items: AzkarDayItemDto[];
}

export interface AzkarCategorySummaryDto {
  category: AzkarCategory;
  total: number;
  completed: number;
}

export interface AzkarSummaryDto {
  date: DateOnly;
  categories: AzkarCategorySummaryDto[];
}

export interface UpdateAzkarLogResponse {
  message: string;
  azkarItemId: number;
  date: DateOnly;
  total: number;
  isCompleted: boolean;
}

export interface AzkarLogDto {
  id: number;
  azkarItemId: number;
  title: string | null;
  text: string;
  category: AzkarCategory;
  date: DateOnly;
  count: number;
  createdAt: string;
  updatedAt: string;
}

export interface AzkarTotalDto {
  azkarItemId: number;
  title: string | null;
  text: string;
  count: number;
}

export interface AzkarHistoryDto {
  date: DateOnly;
  totalCount: number;
  totals: AzkarTotalDto[];
  logs: AzkarLogDto[];
}
