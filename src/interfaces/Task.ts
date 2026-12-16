import { DateOnly, TimeOnly } from "./Habit";

export type TaskPriority = "Low" | "Normal" | "High";

/** اللي بيتبعت في الإضافة والتعديل */
export interface TaskDto {
  title: string;
  notes?: string | null;
  date?: DateOnly | null;
  dueTime?: TimeOnly | null;
  priority: TaskPriority;
  isDone?: boolean | null;
  sortNumber?: number;
}

export interface TaskResponseDto {
  id: number;
  title: string;
  notes: string | null;
  date: DateOnly;
  dueTime: TimeOnly | null;
  priority: TaskPriority;
  isDone: boolean;
  doneAt: string | null;
  sortNumber: number;
  createdAt: string;
}

export interface TaskDaySummaryDto {
  date: DateOnly;
  total: number;
  done: number;
  /** مهام ماخلصتش في أيام فاتت */
  overdueCount: number;
  tasks: TaskResponseDto[];
}

export interface TaskRangeDto {
  from: DateOnly;
  to: DateOnly;
  days: { date: DateOnly; total: number; done: number }[];
}

export const PRIORITY_OPTIONS: { value: TaskPriority; label: string }[] = [
  { value: "High", label: "مهمة جداً" },
  { value: "Normal", label: "عادية" },
  { value: "Low", label: "مش مستعجلة" },
];
