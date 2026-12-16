import { useCallback, useEffect, useState } from "react";
import { AzkarSummaryDto } from "../../interfaces/Azkar";
import { DailySummaryDto } from "../../interfaces/Habit";
import { PrayerDayDto } from "../../interfaces/Prayer";
import { QuranProgressDto } from "../../interfaces/Quran";
import { TaskDaySummaryDto } from "../../interfaces/Task";
import { AzkarLogServices } from "../../Services/AzkarServices";
import HabitServices from "../../Services/HabitServices";
import { PrayerLogServices } from "../../Services/PrayerServices";
import { QuranServices } from "../../Services/QuranServices";
import TaskServices from "../../Services/TaskServices";

export type DayPart = "tasks" | "habits" | "prayers" | "azkar" | "quran";

export interface DayData {
  tasks: TaskDaySummaryDto | null;
  habits: DailySummaryDto | null;
  prayers: PrayerDayDto | null;
  azkar: AzkarSummaryDto | null;
  quran: QuranProgressDto | null;
}

const LOADERS: Record<DayPart, (d: Date) => Promise<unknown>> = {
  tasks: (d) => TaskServices.getDay(d),
  habits: (d) => HabitServices.getDailyHabits(d),
  prayers: (d) => PrayerLogServices.getDay(d),
  azkar: (d) => AzkarLogServices.getSummary(d),
  quran: (d) => QuranServices.getProgress(d),
};

/**
 * كل بيانات اليوم في مكان واحد.
 * كل جزء بيتحمّل لوحده (لو موديول وقع الباقي يشتغل عادي)، و reload("tasks") بيحدّث جزء واحد بس.
 */
export function useDayData(date: Date) {
  const [data, setData] = useState<DayData>({ tasks: null, habits: null, prayers: null, azkar: null, quran: null });
  const [loading, setLoading] = useState(true);
  const key = date.toDateString();

  const reload = useCallback(
    async (...parts: DayPart[]) => {
      const list = parts.length ? parts : (Object.keys(LOADERS) as DayPart[]);
      const results = await Promise.allSettled(list.map((p) => LOADERS[p](date)));
      setData((prev) => {
        const next = { ...prev };
        results.forEach((r, i) => {
          if (r.status === "fulfilled") (next as Record<DayPart, unknown>)[list[i]] = r.value;
        });
        return next;
      });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  );

  useEffect(() => {
    setLoading(true);
    reload().finally(() => setLoading(false));
  }, [reload]);

  return { data, loading, reload };
}

/** نسبة إنجاز اليوم: المهام + العادات + الفروض + ورد القرآن (بند واحد) — نفس حساب الرئيسية */
export function dayAchievement(d: DayData) {
  const quranGoal = d.quran?.dailyGoalPages ?? 0;
  const total =
    (d.tasks?.total ?? 0) + (d.habits?.total ?? 0) + (d.prayers?.fardTotal ?? 0) + (quranGoal > 0 ? 1 : 0);
  const done =
    (d.tasks?.done ?? 0) +
    (d.habits?.completed ?? 0) +
    (d.prayers?.fardDone ?? 0) +
    (quranGoal > 0 && (d.quran?.todayPages ?? 0) >= quranGoal ? 1 : 0);
  return { total, done, pct: total ? Math.round((done / total) * 100) : 0 };
}

export const pct = (part: number, total: number) => (total > 0 ? Math.min(100, Math.round((part / total) * 100)) : 0);

/** "HH:mm:ss" ← → "HH:mm" */
export const toTimeInput = (t: string | null | undefined) => (t ? t.slice(0, 5) : "");
export const fromTimeInput = (t: string) => (t ? `${t}:00` : null);
export const minutesOf = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + (m || 0);
};
