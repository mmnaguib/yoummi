import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useSettings } from "../../Context/SettingsContext";
import { AzkarSummaryDto } from "../../interfaces/Azkar";
import { AzkarLogServices } from "../../Services/AzkarServices";
import { azkarCategoryIcon, azkarCategoryLabel, currentAzkarCategory } from "../../Utils/worship";
import "../../assets/styles/worship.css";

const pct = (part: number, total: number) => (total > 0 ? Math.round((part / total) * 100) : 0);

/**
 * ملخص أذكار اليوم: أذكار الوقت الحالي (صباح/مساء/نوم) في الأول،
 * وتحتها باقي التصنيفات كشرايح صغيرة.
 */
const AzkarNowCard = ({ date }: { date: Date }) => {
  const { settings, format } = useSettings();
  const [summary, setSummary] = useState<AzkarSummaryDto | null>(null);
  const dateKey = date.toDateString();

  useEffect(() => {
    AzkarLogServices.getSummary(date)
      .then(setSummary)
      .catch(() => setSummary(null));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateKey]);

  const now = useMemo(() => currentAzkarCategory(settings), [settings]);
  const current = summary?.categories.find((c) => c.category === now);
  const others = summary?.categories.filter((c) => c.category !== now) ?? [];

  return (
    <section className="card w-now-card">
      <header className="group-header">
        <h2>
          <span aria-hidden>🤲</span> أذكار اليوم
        </h2>
        <Link to="/azkar/tasbeeh" className="w-link">
          📿 السبحة
        </Link>
      </header>

      {current ? (
        <Link to={`/azkar?category=${now}`} className={`w-now-main ${current.completed >= current.total ? "done" : ""}`}>
          <span className="w-now-icon" aria-hidden>
            {azkarCategoryIcon(now)}
          </span>
          <div className="w-now-info">
            <small>وقتها دلوقتي</small>
            <strong>{azkarCategoryLabel(now)}</strong>
            <div className="w-line-progress">
              <span style={{ width: `${pct(current.completed, current.total)}%` }} />
            </div>
          </div>
          <span className="w-now-count">
            {format.number(current.completed)}/{format.number(current.total)}
          </span>
        </Link>
      ) : (
        <p className="muted">{summary ? "مفيش أذكار للوقت ده." : "جاري التحميل..."}</p>
      )}

      {others.length > 0 && (
        <div className="w-now-chips">
          {others.map((c) => (
            <Link
              key={c.category}
              to={`/azkar?category=${c.category}`}
              className={`chip ${c.total > 0 && c.completed >= c.total ? "selected" : ""}`}
            >
              {azkarCategoryIcon(c.category)} {azkarCategoryLabel(c.category)} · {format.number(c.completed)}/
              {format.number(c.total)}
            </Link>
          ))}
        </div>
      )}
    </section>
  );
};

export default AzkarNowCard;
