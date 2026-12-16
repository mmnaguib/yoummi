import { StatsDayDto, StatsPeriod } from "../interfaces/Stats";

export const PERIODS: { value: StatsPeriod; label: string; prevLabel: string }[] = [
  { value: "Week", label: "آخر 7 أيام", prevLabel: "الـ 7 أيام اللي قبلها" },
  { value: "Month", label: "آخر 30 يوم", prevLabel: "الـ 30 يوم اللي قبلها" },
  { value: "Quarter", label: "آخر 3 شهور", prevLabel: "الـ 3 شهور اللي قبلها" },
  { value: "Year", label: "السنة الحالية", prevLabel: "نفس المدة اللي قبلها" },
];

/** مجموعة أيام (يوم / أسبوع / شهر) حسب طول الفترة */
export interface Bucket {
  key: string;
  label: string;
  /** للـ tooltip */
  title: string;
  days: StatsDayDto[];
  tasksTotal: number;
  tasksDone: number;
  habitsScheduled: number;
  habitsDone: number;
  fardTotal: number;
  fardDone: number;
  quranPages: number;
  azkarRate: number;
}

export type Granularity = "day" | "week" | "month";

export const granularityOf = (p: StatsPeriod): Granularity =>
  p === "Quarter" ? "week" : p === "Year" ? "month" : "day";

const parse = (d: string) => new Date(`${d}T00:00:00`);

export function bucketize(days: StatsDayDto[], g: Granularity, locale: string): Bucket[] {
  const fmt = (d: Date, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, o).format(d);
  const groups = new Map<string, StatsDayDto[]>();

  days.forEach((day, i) => {
    const d = parse(day.date);
    const key =
      g === "day" ? day.date : g === "month" ? `${d.getFullYear()}-${d.getMonth()}` : `w${Math.floor(i / 7)}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(day);
  });

  return Array.from(groups.entries()).map(([key, list]) => {
    const first = parse(list[0].date);
    const last = parse(list[list.length - 1].date);
    const sum = (f: (x: StatsDayDto) => number) => list.reduce((s, x) => s + f(x), 0);
    const azkarDays = list.filter((x) => x.azkarRate > 0 || x.active);

    const label =
      g === "day"
        ? days.length <= 7
          ? fmt(first, { weekday: "short" })
          : fmt(first, { day: "numeric" })
        : g === "week"
          ? fmt(first, { day: "numeric", month: "numeric" })
          : fmt(first, { month: "short" });
    const title =
      g === "day"
        ? fmt(first, { weekday: "long", day: "numeric", month: "long" })
        : g === "week"
          ? `${fmt(first, { day: "numeric", month: "short" })} – ${fmt(last, { day: "numeric", month: "short" })}`
          : fmt(first, { month: "long", year: "numeric" });

    return {
      key,
      label,
      title,
      days: list,
      tasksTotal: sum((x) => x.tasksTotal),
      tasksDone: sum((x) => x.tasksDone),
      habitsScheduled: sum((x) => x.habitsScheduled),
      habitsDone: sum((x) => x.habitsDone),
      fardTotal: sum((x) => x.fardTotal),
      fardDone: sum((x) => x.fardDone),
      quranPages: sum((x) => x.quranPages),
      azkarRate: azkarDays.length ? azkarDays.reduce((s, x) => s + x.azkarRate, 0) / azkarDays.length : 0,
    };
  });
}

/** نسبة أو null لو مفيش حاجة مطلوبة (عشان الخط مايوقعش لصفر غلط) */
export const rate = (done: number, total: number) => (total > 0 ? Math.round((done / total) * 100) : null);

/** الفرق عن الفترة اللي قبلها */
export function delta(now: number, prev: number) {
  const diff = Math.round((now - prev) * 10) / 10;
  return { diff, dir: diff > 0 ? "up" : diff < 0 ? "down" : "same" } as const;
}
