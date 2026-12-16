// السيرفر بيبعت ويستقبل الـ enums كنص (JsonStringEnumConverter في Program.cs)

export type HabitCategory =
  | "Health"
  | "Fitness"
  | "Learning"
  | "Productivity"
  | "Lifestyle"
  | "Personal"
  | "Other";

/** Check = تمت / لا ، Count = بالعدد (هدف + وحدة) */
export type HabitTrackingType = "Check" | "Count";

export type WeekDay =
  | "Saturday"
  | "Sunday"
  | "Monday"
  | "Tuesday"
  | "Wednesday"
  | "Thursday"
  | "Friday";

/** على السلك بيبقى نص زي "Everyday" أو "Saturday, Monday" */
export type WeekDaysValue = string;

export type HabitLogStatus = "Done" | "Late" | "Missed" | "Partial";

/** "YYYY-MM-DD" */
export type DateOnly = string;

/** "HH:mm:ss" */
export type TimeOnly = string;

/** اللي بيتبعت للسيرفر في الإضافة والتعديل */
export interface HabitDto {
  title: string;
  category: HabitCategory;
  trackingType: HabitTrackingType;
  targetValue: number | null;
  unit: string | null;
  groupKey: string | null;
  isActive: boolean;
  sortNumber: number;
  scheduleDays: WeekDaysValue;
  reminderTime: TimeOnly | null;
}

export interface HabitResponseDto {
  id: number;
  title: string;
  category: HabitCategory;
  trackingType: HabitTrackingType;
  targetValue: number | null;
  unit: string | null;
  groupKey: string | null;
  isActive: boolean;
  sortNumber: number;
  scheduleDays: WeekDaysValue;
  reminderTime: TimeOnly | null;
  createdAt: string;
}

export interface HabitLogDto {
  status?: HabitLogStatus | null;
  value?: number | null;
  notes?: string | null;
}

export interface HabitLogResponseDto {
  id: number;
  habitId: number;
  date: DateOnly;
  status: HabitLogStatus;
  value: number | null;
  notes: string | null;
  progress: number;
}

export interface DailyHabitDto {
  habit: HabitResponseDto;
  log: HabitLogResponseDto | null;
  isCompleted: boolean;
  currentStreak: number;
}

export interface DailySummaryDto {
  date: DateOnly;
  total: number;
  completed: number;
  habits: DailyHabitDto[];
}

export interface HabitStatsDto {
  habitId: number;
  title: string;
  trackingType: HabitTrackingType;
  unit: string | null;
  currentStreak: number;
  longestStreak: number;
  totalCompleted: number;
  lastCompletedDate: DateOnly | null;
  from: DateOnly;
  to: DateOnly;
  scheduledDays: number;
  completedDays: number;
  lateDays: number;
  partialDays: number;
  missedDays: number;
  completionRate: number;
  totalValue: number | null;
}

export interface HabitsOverviewDto {
  from: DateOnly;
  to: DateOnly;
  overallCompletionRate: number;
  habits: HabitStatsDto[];
}
