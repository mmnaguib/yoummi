import { GoalDuration } from "./Goal";
import { DateOnly, HabitCategory } from "./Habit";
import { AzkarCategory } from "./Azkar";
import { PrayerSlot } from "./Prayer";
import { TaskPriority } from "./Task";

export type StatsPeriod = "Week" | "Month" | "Quarter" | "Year";

export interface StatsSummaryDto {
  completionRate: number;
  tasksDone: number;
  consistentHabits: number;
  trackedHabits: number;
  activeDays: number;
  totalDays: number;
}

export interface StatsDayDto {
  date: DateOnly;
  tasksTotal: number;
  tasksDone: number;
  habitsScheduled: number;
  habitsDone: number;
  fardTotal: number;
  fardDone: number;
  fardOnTime: number;
  quranPages: number;
  /** أذكار الصباح والمساء المكتملة 0 - 100 */
  azkarRate: number;
  active: boolean;
}

export interface StatsDto {
  period: StatsPeriod;
  from: DateOnly;
  to: DateOnly;
  prevFrom: DateOnly;
  prevTo: DateOnly;
  summary: StatsSummaryDto;
  prevSummary: StatsSummaryDto;
  days: StatsDayDto[];
  tasks: {
    total: number;
    done: number;
    remaining: number;
    completionRate: number;
    weeklyRate: number;
    monthlyRate: number;
    byPriority: { priority: TaskPriority; total: number; done: number }[];
  };
  habits: {
    habitId: number;
    title: string;
    category: HabitCategory;
    scheduledDays: number;
    completedDays: number;
    completionRate: number;
    currentStreak: number;
    longestStreak: number;
  }[];
  worship: {
    fardTotal: number;
    fardDone: number;
    fardOnTime: number;
    fardInJamaah: number;
    sunnahDone: number;
    byPrayer: { name: string; slot: PrayerSlot; total: number; done: number; onTime: number }[];
    quranPages: number;
    quranDailyGoal: number;
    quranGoalDays: number;
    quranReadingDays: number;
    azkar: { category: AzkarCategory; completedDays: number; totalDays: number; averageRate: number }[];
    azkarTotalCount: number;
  };
  goals: {
    total: number;
    completed: number;
    inProgress: number;
    pending: number;
    failed: number;
    cancelled: number;
    byDuration: { duration: GoalDuration; total: number; completed: number; active: number; achievementRate: number }[];
  };
}
