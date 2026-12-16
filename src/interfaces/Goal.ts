import { DateOnly } from "./Habit";

export type GoalType =
  | "Personal"
  | "Health"
  | "Education"
  | "Career"
  | "Financial"
  | "Religious"
  | "Social"
  | "Habits"
  | "Skills"
  | "Travel";

export type GoalDuration = "Weekly" | "Monthly" | "Yearly";

export type GoalStatus = "Pending" | "InProgress" | "Completed" | "Failed" | "Cancelled";

export interface GoalDto {
  id: number;
  title: string;
  description: string | null;
  status: GoalStatus;
  type: GoalType;
  duration: GoalDuration;
  startDate: DateOnly;
  endDate: DateOnly;
  /** من 0 لـ 100 */
  progress: number;
  /** فاضل كام يوم (سالب = عدّى) */
  daysLeft: number;
  isOverdue: boolean;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface GoalInputDto {
  title: string;
  description?: string | null;
  type: GoalType;
  duration: GoalDuration;
  startDate?: DateOnly | null;
  endDate?: DateOnly | null;
  /** في التعديل بس */
  status?: GoalStatus | null;
}

export interface GoalsSummaryDto {
  total: number;
  active: number;
  completed: number;
  overdue: number;
  averageProgress: number;
  activeByDuration: Partial<Record<GoalDuration, number>>;
}

export interface GoalsFilter {
  duration?: GoalDuration;
  type?: GoalType;
  status?: GoalStatus;
}
