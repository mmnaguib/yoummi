import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useSettings } from "../../Context/SettingsContext";
import { getPrayerDay, PRAYER_ICONS, splitDuration } from "../../Utils/prayerTimes";
import { ASR_METHODS, CALCULATION_METHODS } from "../../Utils/settingsOptions";
import "../../assets/styles/prayer.css";

/** ساعة بتتحدث كل ثانية (للعداد التنازلي) */
function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

/** مواقيت النهارده + الصلاة الجاية، وبتتحدث لوحدها لما وقت الصلاة ييجي */
function usePrayerDay() {
  const { settings } = useSettings();
  const now = useNow();
  // بنعيد الحساب لما الدقيقة تتغير بس (مش كل ثانية)
  const minuteKey = Math.floor(now.getTime() / 60_000);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const day = useMemo(() => getPrayerDay(settings, now), [settings, minuteKey]);
  return { day, now, settings };
}

const Countdown = ({ ms }: { ms: number }) => {
  const { format } = useSettings();
  const { hours, minutes, seconds } = splitDuration(ms);
  const two = (n: number) => format.number(n).padStart(2, format.number(0));
  return (
    <span className="countdown" dir="ltr" role="timer">
      {two(hours)}:{two(minutes)}:{two(seconds)}
    </span>
  );
};

/** وصف المتبقي بالكلام: "ساعتين و١٥ دقيقة" */
function remainingText(ms: number, num: (n: number) => string) {
  const { hours, minutes } = splitDuration(ms + 59_999); // نقرّب لفوق للدقيقة
  const h = hours === 0 ? "" : hours === 1 ? "ساعة" : hours === 2 ? "ساعتين" : `${num(hours)} ساعات`;
  const m = minutes === 0 ? "" : minutes === 1 ? "دقيقة" : minutes === 2 ? "دقيقتين" : `${num(minutes)} دقيقة`;
  return [h, m].filter(Boolean).join(" و") || "أقل من دقيقة";
}

const NoLocation = ({ compact }: { compact?: boolean }) => (
  <div className={`card prayer-empty ${compact ? "compact" : ""}`}>
    <span aria-hidden>🕌</span>
    <p>حدد مدينتك عشان تظهر مواقيت الصلاة والمتبقي على الصلاة الجاية.</p>
    <Link to="/profile?tab=settings" className="btn btn-primary btn-sm">
      تحديد المدينة
    </Link>
  </div>
);

/* ================== الشريط المختصر (الصفحة الرئيسية) ================== */
export const NextPrayerBanner = () => {
  const { day, now, settings } = usePrayerDay();
  const { format } = useSettings();

  if (settings.latitude == null || settings.longitude == null) return <NoLocation compact />;
  if (!day) return null;

  const remaining = day.next.time.getTime() - now.getTime();

  return (
    <Link to="/prayers" className="card next-prayer-banner">
      <div className="next-prayer-icon" aria-hidden>
        {PRAYER_ICONS[day.next.key]}
      </div>
      <div className="next-prayer-info">
        <span className="next-prayer-caption">الصلاة الجاية{day.next.tomorrow ? " (بكرة)" : ""}</span>
        <strong>
          {day.next.label} <span className="muted">{format.time(day.next.time)}</span>
        </strong>
        <span className="next-prayer-remaining">باقي {remainingText(remaining, format.number)}</span>
      </div>
      <Countdown ms={remaining} />
    </Link>
  );
};

/* ================== الكارت الكامل (صفحة صلاتي) ================== */
export const PrayerTimesCard = () => {
  const { day, now, settings } = usePrayerDay();
  const { format } = useSettings();

  if (settings.latitude == null || settings.longitude == null) return <NoLocation />;
  if (!day) return null;

  const remaining = day.next.time.getTime() - now.getTime();

  return (
    <section className="card prayer-card">
      <header className="prayer-card-head">
        <div>
          <h2>مواقيت الصلاة{settings.city ? ` في ${settings.city}` : ""}</h2>
          <p className="muted">{format.date(format.today(), { weekday: true })}</p>
        </div>
        <Link to="/profile?tab=settings" className="btn btn-secondary btn-sm">
          تغيير المدينة
        </Link>
      </header>

      <div className="prayer-next">
        <div>
          <span className="next-prayer-caption">الصلاة الجاية{day.next.tomorrow ? " (بكرة)" : ""}</span>
          <strong>
            {PRAYER_ICONS[day.next.key]} {day.next.label} - {format.time(day.next.time)}
          </strong>
          <span className="next-prayer-remaining">باقي {remainingText(remaining, format.number)}</span>
        </div>
        <Countdown ms={remaining} />
      </div>

      <ul className="prayer-times">
        {day.times.map((p) => {
          const isNext = !day.next.tomorrow && day.next.key === p.key;
          const isCurrent = day.current === p.key;
          const passed = p.time.getTime() <= now.getTime() && !isCurrent;
          return (
            <li key={p.key} className={[isNext && "next", isCurrent && "current", passed && "passed"].filter(Boolean).join(" ")}>
              <span aria-hidden className="prayer-icon">
                {PRAYER_ICONS[p.key]}
              </span>
              <span>{p.label}</span>
              <strong>{format.time(p.time)}</strong>
              {isNext && <small>الجاية</small>}
              {isCurrent && <small>وقتها دلوقتي</small>}
            </li>
          );
        })}
      </ul>

      <footer className="prayer-card-foot muted">
        <span>🧭 القبلة {format.number(Math.round(day.qibla))}° من الشمال</span>
        <span>
          {CALCULATION_METHODS.find((m) => m.value === settings.calculationMethod)?.label} · العصر:{" "}
          {ASR_METHODS.find((a) => a.value === settings.asrMethod)?.label}
        </span>
      </footer>
    </section>
  );
};

/* ================== نسخة مختصرة (كارت الرئيسية) ================== */
export const PrayerTimesCompact = () => {
  const { day, now, settings } = usePrayerDay();
  const { format } = useSettings();

  if (settings.latitude == null || settings.longitude == null) {
    return (
      <div className="pt-empty">
        <span aria-hidden>🕌</span>
        <p>حدد مدينتك عشان تظهر المواقيت</p>
        <Link to="/profile?tab=settings" className="pill-btn">
          تحديد المدينة
        </Link>
      </div>
    );
  }
  if (!day) return null;

  const remaining = day.next.time.getTime() - now.getTime();

  return (
    <div className="pt-compact">
      <div className="pt-next">
        <span className="pt-next-icon" aria-hidden>
          {PRAYER_ICONS[day.next.key]}
        </span>
        <div className="pt-next-info">
          <small>الصلاة الجاية{day.next.tomorrow ? " (بكرة)" : ""}</small>
          <strong>
            {day.next.label} · {format.time(day.next.time)}
          </strong>
        </div>
        <Countdown ms={remaining} />
      </div>

      <ul className="pt-list">
        {day.times.map((p) => {
          const isNext = !day.next.tomorrow && day.next.key === p.key;
          const isCurrent = day.current === p.key;
          const passed = p.time.getTime() <= now.getTime() && !isCurrent;
          const cls = [
            p.key === "sunrise" && "sunrise",
            isNext && "next",
            isCurrent && "current",
            passed && "passed",
          ]
            .filter(Boolean)
            .join(" ");
          return (
            <li key={p.key} className={cls}>
              <span aria-hidden>{PRAYER_ICONS[p.key]}</span>
              <span className="pt-name">{p.label}</span>
              <strong>{format.time(p.time)}</strong>
            </li>
          );
        })}
      </ul>

      {settings.city && <p className="pt-city">📍 {settings.city}</p>}
    </div>
  );
};
