import { GoalDuration, GoalStatus, GoalType } from "../interfaces/Goal";
import { DateOnly } from "../interfaces/Habit";
import { NoteColor, NoteType } from "../interfaces/Note";
import { formatDateOnly } from "./DateFormat";

// ================== الأهداف ==================

export const GOAL_TYPES: { value: GoalType; label: string; icon: string; color: string }[] = [
  { value: "Personal", label: "شخصي", icon: "🌱", color: "#5a8a57" },
  { value: "Health", label: "صحة", icon: "💪", color: "#d9534f" },
  { value: "Education", label: "تعليم", icon: "🎓", color: "#3b82f6" },
  { value: "Career", label: "شغل", icon: "💼", color: "#6366f1" },
  { value: "Financial", label: "مالي", icon: "💰", color: "#c99a1a" },
  { value: "Religious", label: "ديني", icon: "🕌", color: "#0f766e" },
  { value: "Social", label: "اجتماعي", icon: "🤝", color: "#db2777" },
  { value: "Habits", label: "عادات", icon: "🔁", color: "#7c3aed" },
  { value: "Skills", label: "مهارات", icon: "🛠️", color: "#ea580c" },
  { value: "Travel", label: "سفر", icon: "✈️", color: "#0284c7" },
];

export const GOAL_DURATIONS: { value: GoalDuration; label: string; short: string }[] = [
  { value: "Weekly", label: "أهداف الأسبوع", short: "أسبوعي" },
  { value: "Monthly", label: "أهداف الشهر", short: "شهري" },
  { value: "Yearly", label: "أهداف السنة", short: "سنوي" },
];

export const GOAL_STATUSES: { value: GoalStatus; label: string; icon: string }[] = [
  { value: "Pending", label: "لسه مابدأتش", icon: "⏳" },
  { value: "InProgress", label: "شغال عليه", icon: "🚀" },
  { value: "Completed", label: "اتحقق", icon: "✅" },
  { value: "Failed", label: "ماتحققش", icon: "❌" },
  { value: "Cancelled", label: "اتلغى", icon: "⛔" },
];

export const goalType = (t: GoalType) => GOAL_TYPES.find((o) => o.value === t) ?? GOAL_TYPES[0];
export const goalStatus = (s: GoalStatus) => GOAL_STATUSES.find((o) => o.value === s) ?? GOAL_STATUSES[0];
export const goalDurationShort = (d: GoalDuration) => GOAL_DURATIONS.find((o) => o.value === d)?.short ?? d;

export const isGoalActive = (s: GoalStatus) => s === "Pending" || s === "InProgress";

const parseDateOnly = (d: DateOnly) => new Date(`${d}T00:00:00`);

/** نفس حساب السيرفر: أسبوع = 7 أيام، شهر/سنة لحد اليوم اللي قبل نفس التاريخ */
export function defaultGoalEnd(start: DateOnly, duration: GoalDuration): DateOnly {
  const d = parseDateOnly(start);
  if (duration === "Weekly") d.setDate(d.getDate() + 6);
  else if (duration === "Monthly") {
    d.setMonth(d.getMonth() + 1);
    d.setDate(d.getDate() - 1);
  } else {
    d.setFullYear(d.getFullYear() + 1);
    d.setDate(d.getDate() - 1);
  }
  return formatDateOnly(d);
}

/** نسبة الوقت اللي عدّى من مدة الهدف (عشان نقارنها بالتقدم) */
export function timeElapsedPct(start: DateOnly, end: DateOnly, today: Date) {
  const s = parseDateOnly(start).getTime();
  const e = parseDateOnly(end).getTime() + 86_400_000; // آخر يوم داخل
  const t = today.getTime();
  if (t <= s) return 0;
  if (t >= e) return 100;
  return Math.round(((t - s) / (e - s)) * 100);
}

// ================== الملاحظات ==================

export const NOTE_TYPES: { value: NoteType; label: string; icon: string }[] = [
  { value: "Personal", label: "شخصي", icon: "🙂" },
  { value: "Work", label: "شغل", icon: "💼" },
  { value: "Study", label: "مذاكرة", icon: "📚" },
  { value: "Ideas", label: "أفكار", icon: "💡" },
  { value: "Projects", label: "مشاريع", icon: "🧩" },
  { value: "Meetings", label: "اجتماعات", icon: "👥" },
  { value: "Reminders", label: "تذكير", icon: "⏰" },
  { value: "Important", label: "مهم", icon: "⭐" },
  { value: "Quotes", label: "اقتباسات", icon: "💬" },
  { value: "Other", label: "أخرى", icon: "🗂️" },
];

export const NOTE_COLORS: { value: NoteColor | null; label: string }[] = [
  { value: null, label: "من غير لون" },
  { value: "yellow", label: "أصفر" },
  { value: "green", label: "أخضر" },
  { value: "blue", label: "أزرق" },
  { value: "pink", label: "وردي" },
  { value: "purple", label: "بنفسجي" },
  { value: "orange", label: "برتقالي" },
  { value: "gray", label: "رمادي" },
];

export const noteType = (t: NoteType) => NOTE_TYPES.find((o) => o.value === t) ?? NOTE_TYPES[0];
