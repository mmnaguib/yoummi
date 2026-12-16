import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Check } from "lucide-react";
import { useSettings } from "../../Context/SettingsContext";
import { AzkarSummaryDto } from "../../interfaces/Azkar";
import { QuranProgressDto, QuranSurahDto } from "../../interfaces/Quran";
import { QuranServices } from "../../Services/QuranServices";
import { surahForPage } from "../../Utils/quran";
import { azkarCategoryIcon, azkarCategoryLabel, currentAzkarCategory } from "../../Utils/worship";
import Ring from "./Ring";
import { pct } from "./useDayData";

/** أذكار الوقت الحالي (صباح / مساء / نوم) */
export const DayAzkarCard = ({ azkar }: { azkar: AzkarSummaryDto | null }) => {
  const { settings, format } = useSettings();
  const n = format.number;
  const now = useMemo(() => currentAzkarCategory(settings), [settings]);
  const current = azkar?.categories.find((c) => c.category === now);
  const done = !!current && current.total > 0 && current.completed >= current.total;
  const p = current ? pct(current.completed, current.total) : 0;

  return (
    <section className="card d-card d-azkar tint-green-card">
      <header className="d-card-head">
        <h2>
          <span className="d-head-emoji" aria-hidden>
            🤲
          </span>
          أذكار اليوم
        </h2>
      </header>
      <div className="d-azkar-body">
        <div className="d-azkar-text">
          <strong>
            {azkarCategoryIcon(now)} {azkarCategoryLabel(now)}
          </strong>
          <small className="muted">
            {current ? `قريت ${n(current.completed)} من ${n(current.total)} ذكر` : "جاري التحميل..."}
          </small>
          <div className="d-bar thick">
            <span style={{ width: `${p}%` }} />
          </div>
        </div>
        <span className={`d-azkar-badge ${done ? "done" : ""}`}>{done ? <Check size={22} strokeWidth={3} /> : `${n(p)}%`}</span>
      </div>
      <Link to={`/azkar?category=${now}`} className="btn btn-secondary btn-sm d-card-btn">
        {done ? "عرض الأذكار" : "كمّل أذكارك"}
      </Link>
    </section>
  );
};

/** الورد القرآني: صفحات النهارده من الهدف + مكان القراءة */
export const DayQuranCard = ({ quran }: { quran: QuranProgressDto | null }) => {
  const { format } = useSettings();
  const n = format.number;
  const [surahs, setSurahs] = useState<QuranSurahDto[]>([]);

  useEffect(() => {
    QuranServices.getSurahs().then(setSurahs).catch(() => undefined);
  }, []);

  const goal = quran?.dailyGoalPages ?? 0;
  const read = quran?.todayPages ?? 0;
  const last = quran?.lastPage ?? 1;
  const surah = surahForPage(surahs, last);

  return (
    <section className="card d-card d-quran">
      <header className="d-card-head">
        <h2>
          <span className="d-head-emoji" aria-hidden>
            📖
          </span>
          الورد القرآني
        </h2>
      </header>
      <div className="d-quran-body">
        <Ring value={pct(read, goal)} size={96} stroke={8}>
          <strong className="d-ring-big">{n(pct(read, goal))}%</strong>
        </Ring>
        <dl className="d-quran-facts">
          <div>
            <dt>الهدف اليومي</dt>
            <dd>{n(goal)} صفحة</dd>
          </div>
          <div>
            <dt>قريت لحد دلوقتي</dt>
            <dd>{n(read)} صفحة</dd>
          </div>
          <div>
            <dt>العلامة</dt>
            <dd>
              ص {n(last)}
              {surah ? ` · ${surah.name}` : ""}
            </dd>
          </div>
        </dl>
      </div>
      <Link to={`/quran/page/${last}`} className="btn btn-secondary btn-sm d-card-btn">
        متابعة القراءة
      </Link>
    </section>
  );
};
