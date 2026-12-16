import React, { useEffect, useMemo, useRef } from "react";
import { Link } from "react-router-dom";
import { Clock3 } from "lucide-react";
import { useSettings } from "../../Context/SettingsContext";
import { categoryIcon } from "../../Utils/Habits";
import { getPrayerDay } from "../../Utils/prayerTimes";
import { SLOT_TO_TIME_KEY } from "../../Utils/worship";
import { DayData, minutesOf } from "./useDayData";

interface Event {
  id: string;
  minutes: number;
  label: string;
  icon: string;
  kind: "prayer" | "task" | "habit";
  done: boolean;
  to: string;
}

const PRAYER_KEYS = ["fajr", "dhuhr", "asr", "maghrib", "isha"] as const;

/** الدقايق من نص الليل في المنطقة الزمنية بتاعة المستخدم */
function minutesInZone(date: Date, timeZone: string) {
  try {
    const parts = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(date);
    const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0) % 24;
    const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
    return h * 60 + m;
  } catch {
    return date.getHours() * 60 + date.getMinutes();
  }
}

/** الجدول الزمني: الصلوات + المهام اللي ليها وقت + العادات اللي ليها تذكير، مترتبين بالوقت */
const DayTimeline = ({ data, isToday }: { data: DayData; isToday: boolean }) => {
  const { settings, format } = useSettings();
  const scroller = useRef<HTMLDivElement>(null);

  const events = useMemo(() => {
    const list: Event[] = [];
    const times = getPrayerDay(settings);
    const fard = data.prayers?.items.filter((i) => i.prayer.type === "Fard") ?? [];

    // الصلوات (لو الموقع متحدد في الإعدادات)
    if (times) {
      for (const key of PRAYER_KEYS) {
        const t = times.times.find((p) => p.key === key);
        if (!t) continue;
        const item = fard.find((f) => SLOT_TO_TIME_KEY[f.prayer.slot] === key);
        list.push({
          id: `p-${key}`,
          minutes: minutesInZone(t.time, settings.timeZone),
          label: `صلاة ${t.label}`,
          icon: "🕌",
          kind: "prayer",
          done: !!item?.log && item.log.status !== "Missed",
          to: "/prayers",
        });
      }
    }

    for (const t of data.tasks?.tasks ?? []) {
      if (!t.dueTime) continue;
      list.push({ id: `t-${t.id}`, minutes: minutesOf(t.dueTime), label: t.title, icon: "✅", kind: "task", done: t.isDone, to: "/tasks" });
    }

    for (const h of data.habits?.habits ?? []) {
      if (!h.habit.reminderTime) continue;
      list.push({
        id: `h-${h.habit.id}`,
        minutes: minutesOf(h.habit.reminderTime),
        label: h.habit.title,
        icon: categoryIcon(h.habit.category),
        kind: "habit",
        done: h.isCompleted,
        to: "/habits",
      });
    }

    return list.sort((a, b) => a.minutes - b.minutes);
  }, [data, settings]);

  const nowMin = isToday ? minutesInZone(new Date(), settings.timeZone) : -1;
  const nextIndex = isToday ? events.findIndex((e) => e.minutes >= nowMin) : -1;

  // نوصل لأقرب حاجة جاية
  useEffect(() => {
    const el = scroller.current?.querySelector<HTMLElement>(".d-tl-item.next");
    el?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [nextIndex, events.length]);

  const fmt = (m: number) =>
    format.time(`${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`);

  return (
    <section className="card d-card d-timeline">
      <header className="d-card-head">
        <h2>
          <Clock3 size={19} className="d-head-icon" /> جدول اليوم الزمني
        </h2>
        <span className="d-legend">
          <i className="k-prayer" /> صلاة <i className="k-task" /> مهمة <i className="k-habit" /> عادة
        </span>
      </header>

      {events.length === 0 ? (
        <p className="muted d-empty">
          حط وقت للمهام أو تذكير للعادات، وحدد موقعك في الإعدادات عشان مواعيد الصلاة تظهر هنا.
        </p>
      ) : (
        <div className="d-tl-scroll" ref={scroller}>
          <ol className="d-tl">
            {events.map((e, i) => {
              const past = isToday && e.minutes < nowMin;
              return (
                <li
                  key={e.id}
                  className={`d-tl-item k-${e.kind} ${e.done ? "done" : ""} ${past ? "past" : ""} ${i === nextIndex ? "next" : ""}`}
                >
                  <Link to={e.to}>
                    <span className="d-tl-icon" aria-hidden>
                      {e.done ? "✓" : e.icon}
                    </span>
                    <span className="d-tl-time">{fmt(e.minutes)}</span>
                    <span className="d-tl-label">{e.label}</span>
                    {i === nextIndex && <span className="d-tl-now">الجاي</span>}
                  </Link>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </section>
  );
};

export default DayTimeline;
