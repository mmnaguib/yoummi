import React, { useMemo } from "react";
import { CalendarDays } from "lucide-react";
import DayHabits from "../Components/day/DayHabits";
import DaySummary from "../Components/day/DaySummary";
import DayTasks from "../Components/day/DayTasks";
import DayTimeline from "../Components/day/DayTimeline";
import DayWorship from "../Components/day/DayWorship";
import { DayAzkarCard, DayQuranCard } from "../Components/day/DayWorshipCards";
import { useDayData } from "../Components/day/useDayData";
import { useSettings } from "../Context/SettingsContext";
import { quotes } from "../Utils/Quotes";
import { addDays, useToday } from "../Utils/useToday";
import "../assets/styles/habits.css";
import "../assets/styles/day.css";

/** التاريخ الهجري (مع تعديل الأيام من الإعدادات) */
function hijriOf(date: Date, locale: string, adjust: number) {
  try {
    return new Intl.DateTimeFormat(`${locale}-u-ca-islamic-umalqura`, {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(addDays(date, adjust));
  } catch {
    return "";
  }
}

/**
 * يومي: كل اللي محتاجه النهارده في صفحة واحدة
 * 1) ملخص اليوم  2) المهام  3) العادات  4) العبادات  5) الجدول الزمني
 */
const Day = () => {
  const { settings, format } = useSettings();
  const today = useToday();
  const { data, loading, reload } = useDayData(today);

  // اقتباس اليوم (ثابت طول اليوم)
  const quote = useMemo(() => {
    const start = new Date(today.getFullYear(), 0, 0);
    const dayOfYear = Math.floor((today.getTime() - start.getTime()) / 86_400_000);
    return quotes[dayOfYear % quotes.length];
  }, [today]);

  return (
    <div className="page day-page">
      {/* العنوان + التاريخ */}
      <header className="d-header">
        <div className="d-title">
          <span className="d-title-icon" aria-hidden>
            <CalendarDays size={24} />
          </span>
          <div>
            <h1>يومي</h1>
            <p className="muted">كل ما تحتاجه في يوم واحد لتنظيم حياتك وتحقيق أهدافك</p>
          </div>
        </div>
        <div className="d-date">
          <CalendarDays size={20} aria-hidden />
          <div>
            <strong>{format.date(today, { weekday: true, gregorianOnly: true })}</strong>
            <small>{hijriOf(today, format.locale, settings.hijriAdjustment)}</small>
          </div>
        </div>
      </header>

      {/* 1) ملخص اليوم */}
      <DaySummary data={data} />

      {/* 2) المهام + 4) العبادات */}
      <div className="d-row d-row-main">
        <DayTasks date={today} summary={data.tasks} onChanged={() => reload("tasks")} />
        <DayWorship
          prayers={data.prayers}
          azkar={data.azkar}
          quran={data.quran}
          onPrayerLogged={() => reload("prayers")}
        />
      </div>

      {/* 3) العادات + الأذكار + الورد */}
      <div className="d-row d-row-three">
        <DayAzkarCard azkar={data.azkar} />
        <DayQuranCard quran={data.quran} />
        <DayHabits date={today} summary={data.habits} onChanged={() => reload("habits")} />
      </div>

      {/* 5) الجدول الزمني */}
      {!loading && <DayTimeline data={data} isToday />}

      {/* رسالة اليوم */}
      <footer className="d-banner">
        <p>
          <span aria-hidden>💚</span> {quote}
        </p>
      </footer>
    </div>
  );
};

export default Day;
