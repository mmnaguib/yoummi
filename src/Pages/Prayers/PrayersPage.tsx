import React, { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import PrayerChecklist from "../../Components/prayer/PrayerChecklist";
import { PrayerTimesCard } from "../../Components/prayer/PrayerTimes";
import { useSettings } from "../../Context/SettingsContext";
import { PrayerDayDto, PrayerRangeDto } from "../../interfaces/Prayer";
import { PrayerLogServices } from "../../Services/PrayerServices";
import { addDays, useToday } from "../../Utils/useToday";
import "../../assets/styles/habits.css";
import "../../assets/styles/worship.css";

/** صفحة صلاتي: المواقيت + تسجيل صلوات اليوم (أو يوم فات للقضاء) + آخر 7 أيام */
const PrayersPage = () => {
  const { format } = useSettings();
  const today = useToday();
  const [date, setDate] = useState(today);
  const [day, setDay] = useState<PrayerDayDto | null>(null);
  const [week, setWeek] = useState<PrayerRangeDto | null>(null);

  useEffect(() => setDate(today), [today]);

  const isToday = date.toDateString() === today.toDateString();

  const loadWeek = useCallback(() => {
    PrayerLogServices.getRange(addDays(today, -6), today)
      .then(setWeek)
      .catch(() => setWeek(null));
  }, [today]);

  useEffect(() => {
    loadWeek();
  }, [loadWeek]);

  // بعد كل تسجيل: نحدّث الملخص والأسبوع
  const onLoaded = useCallback(
    (d: PrayerDayDto) => {
      setDay(d);
      loadWeek();
    },
    [loadWeek],
  );

  const n = format.number;
  const weekDone = week?.days.reduce((s, d) => s + d.fardDone, 0) ?? 0;
  const weekJamaah = week?.days.reduce((s, d) => s + d.fardInJamaah, 0) ?? 0;
  const weekTotal = (week?.fardTotal ?? 0) * (week?.days.length ?? 0);

  const dayName = (d: string) => {
    try {
      return new Intl.DateTimeFormat(format.locale, { weekday: "short" }).format(new Date(d + "T00:00:00"));
    } catch {
      return d;
    }
  };

  return (
    <div className="page w-page">
      <header className="page-header">
        <div>
          <h1>🕌 صلاتي</h1>
          <p className="muted">سجّل صلواتك وتابع التزامك</p>
        </div>
        {day && (
          <span className="badge badge-large">
            {n(day.fardDone)} من {n(day.fardTotal)} فروض
          </span>
        )}
      </header>

      <div className="w-two-cols">
        <div className="w-col-main">
          <section className="card">
            <div className="w-day-nav">
              <button type="button" className="w-icon-btn" onClick={() => setDate((d) => addDays(d, -1))} aria-label="اليوم اللي قبله">
                <ChevronRight size={18} />
              </button>
              <div className="w-day-label">
                <strong>{isToday ? "النهارده" : format.date(date, { weekday: true })}</strong>
                {isToday && <small>{format.date(date, { weekday: true })}</small>}
                {!isToday && <small>تسجيل قضاء / يوم فات</small>}
              </div>
              <button
                type="button"
                className="w-icon-btn"
                onClick={() => setDate((d) => addDays(d, 1))}
                disabled={isToday}
                aria-label="اليوم اللي بعده"
              >
                <ChevronLeft size={18} />
              </button>
            </div>

            <PrayerChecklist date={date} onLoaded={onLoaded} />
          </section>
        </div>

        <aside className="w-col-side">
          {isToday && <PrayerTimesCard />}

          {week && (
            <section className="card w-week-card">
              <h3 className="w-section-title">آخر 7 أيام</h3>
              <div className="w-week-bars">
                {week.days.map((d) => {
                  const p = week.fardTotal ? Math.round((d.fardDone / week.fardTotal) * 100) : 0;
                  return (
                    <div key={d.date} className="w-week-col" title={`${n(d.fardDone)} / ${n(week.fardTotal)}`}>
                      <div className="w-week-track">
                        <span style={{ height: `${d.fardDone ? Math.max(8, p) : 0}%` }} />
                      </div>
                      <small>{dayName(d.date)}</small>
                    </div>
                  );
                })}
              </div>
              <div className="w-week-stats">
                <span>
                  ✓ {n(weekDone)} / {n(weekTotal)} فرض
                </span>
                <span>👥 {n(weekJamaah)} في جماعة</span>
              </div>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
};

export default PrayersPage;
