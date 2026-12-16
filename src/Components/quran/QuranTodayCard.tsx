import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSettings } from "../../Context/SettingsContext";
import { QuranProgressDto, QuranSurahDto } from "../../interfaces/Quran";
import { QuranServices } from "../../Services/QuranServices";
import { surahForPage } from "../../Utils/quran";
import "../../assets/styles/worship.css";
import "../../assets/styles/quran.css";

/** ورد القرآن النهارده + مكان القراءة (صفحة يومي) */
const QuranTodayCard = ({ date }: { date: Date }) => {
  const { format } = useSettings();
  const n = format.number;
  const [progress, setProgress] = useState<QuranProgressDto | null>(null);
  const [surahs, setSurahs] = useState<QuranSurahDto[]>([]);
  const dateKey = date.toDateString();

  useEffect(() => {
    QuranServices.getProgress(date).then(setProgress).catch(() => setProgress(null));
    QuranServices.getSurahs().then(setSurahs).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateKey]);

  const goal = progress?.dailyGoalPages ?? 0;
  const done = progress?.todayPages ?? 0;
  const pct = goal ? Math.min(100, Math.round((done / goal) * 100)) : 0;
  const last = progress?.lastPage ?? 1;
  const surah = surahForPage(surahs, last);

  return (
    <section className="card w-now-card">
      <header className="group-header">
        <h2>
          <span aria-hidden>📖</span> ورد القرآن
        </h2>
        <span className={`group-count ${goal > 0 && done >= goal ? "all-done" : ""}`}>
          {n(done)} / {n(goal)}
        </span>
      </header>

      <div className="q-mini">
        <div className="q-ring" style={{ "--progress": `${pct}%` } as React.CSSProperties}>
          <span>{n(pct)}%</span>
        </div>
        <div className="q-mini-info">
          <p className="muted">
            🔖 صفحة {n(last)}
            {surah && ` · سورة ${surah.name}`}
          </p>
          <div className="q-mini-actions">
            <Link to={`/quran/page/${last}`} className="btn btn-primary btn-sm">
              كمّل القراءة
            </Link>
            <Link to="/quran?tab=wird" className="btn btn-secondary btn-sm">
              سجّل ورد
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default QuranTodayCard;
