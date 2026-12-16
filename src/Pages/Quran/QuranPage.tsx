import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { useSettings } from "../../Context/SettingsContext";
import {
  QuranDayDto,
  QuranJuzDto,
  QuranLogDto,
  QuranLogInputDto,
  QuranLogType,
  QuranProgressDto,
  QuranRangeDto,
  QuranSurahDto,
} from "../../interfaces/Quran";
import { QuranLogServices, QuranServices } from "../../Services/QuranServices";
import { getErrorMessage } from "../../Utils/apiError";
import { formatDateOnly } from "../../Utils/DateFormat";
import { clampPage, QURAN_LOG_TYPES, quranLogTypeLabel, surahForPage, TOTAL_PAGES } from "../../Utils/quran";
import { addDays, useToday } from "../../Utils/useToday";
import "../../assets/styles/habits.css";
import "../../assets/styles/worship.css";
import "../../assets/styles/quran.css";

type Tab = "surahs" | "juz" | "wird";

/** صفحة القرآن: الورد اليومي + العلامة + فهرس السور والأجزاء + تسجيل الورد */
const QuranPage = () => {
  const { format } = useSettings();
  const today = useToday();
  const n = format.number;
  const [params, setParams] = useSearchParams();
  const tab = (params.get("tab") as Tab) || "surahs";

  const [surahs, setSurahs] = useState<QuranSurahDto[]>([]);
  const [juz, setJuz] = useState<QuranJuzDto[]>([]);
  const [progress, setProgress] = useState<QuranProgressDto | null>(null);
  const [day, setDay] = useState<QuranDayDto | null>(null);
  const [week, setWeek] = useState<QuranRangeDto | null>(null);
  const [search, setSearch] = useState("");
  const [goalDraft, setGoalDraft] = useState<number | null>(null);

  const loadMine = useCallback(async () => {
    try {
      const [p, d, w] = await Promise.all([
        QuranServices.getProgress(today),
        QuranLogServices.getDay(today),
        QuranLogServices.getRange(addDays(today, -6), today),
      ]);
      setProgress(p);
      setDay(d);
      setWeek(w);
    } catch (err) {
      toast.error(getErrorMessage(err, "تعذر تحميل الورد"));
    }
  }, [today]);

  useEffect(() => {
    QuranServices.getSurahs().then(setSurahs).catch((err) => toast.error(getErrorMessage(err, "تعذر تحميل السور")));
    QuranServices.getJuz().then(setJuz).catch(() => undefined);
  }, []);

  useEffect(() => {
    loadMine();
  }, [loadMine]);

  const saveGoal = async () => {
    if (goalDraft == null) return;
    try {
      setProgress(await QuranServices.updateProgress({ dailyGoalPages: clampPage(goalDraft) }, today));
      setGoalDraft(null);
      loadMine();
    } catch (err) {
      toast.error(getErrorMessage(err, "تعذر حفظ الورد"));
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim();
    if (!q) return surahs;
    return surahs.filter((s) => s.name.includes(q) || String(s.number) === q || s.englishName.toLowerCase().includes(q.toLowerCase()));
  }, [surahs, search]);

  const goal = progress?.dailyGoalPages ?? 0;
  const todayPages = progress?.todayPages ?? 0;
  const pct = goal ? Math.min(100, Math.round((todayPages / goal) * 100)) : 0;
  const lastPage = progress?.lastPage ?? 1;
  const currentSurah = surahForPage(surahs, lastPage);
  const khatmaPct = Math.round(((lastPage - 1) / TOTAL_PAGES) * 100);

  return (
    <div className="page w-page q-page">
      <header className="page-header">
        <div>
          <h1>📖 القرآن الكريم</h1>
          <p className="muted">وردك اليومي ومكان قراءتك</p>
        </div>
        <Link to={`/quran/page/${lastPage}`} className="btn btn-primary">
          كمّل القراءة
        </Link>
      </header>

      {/* ============ الورد + العلامة ============ */}
      <div className="q-hero">
        <section className="card q-goal-card">
          <div className="q-ring" style={{ "--progress": `${pct}%` } as React.CSSProperties}>
            <span>
              {n(todayPages)}
              <small>/{n(goal)}</small>
            </span>
          </div>
          <div className="q-goal-info">
            <strong>ورد النهارده</strong>
            <p className="muted">
              {todayPages >= goal && goal > 0 ? "ما شاء الله، خلصت وردك 🎉" : `فاضل ${n(Math.max(0, goal - todayPages))} صفحة`}
            </p>
            <div className="q-goal-edit">
              <span>الورد اليومي:</span>
              <input
                type="number"
                min={1}
                max={TOTAL_PAGES}
                value={goalDraft ?? goal}
                onChange={(e) => setGoalDraft(Number(e.target.value) || 1)}
              />
              <span>صفحة</span>
              {goalDraft != null && goalDraft !== goal && (
                <button type="button" className="btn btn-primary btn-sm" onClick={saveGoal}>
                  حفظ
                </button>
              )}
            </div>
          </div>
        </section>

        <Link to={`/quran/page/${lastPage}`} className="card q-bookmark-card">
          <span className="q-bookmark-icon" aria-hidden>
            🔖
          </span>
          <div>
            <small className="muted">وقفت عند</small>
            <strong>
              صفحة {n(lastPage)}
              {currentSurah && ` · سورة ${currentSurah.name}`}
            </strong>
            <div className="w-line-progress">
              <span style={{ width: `${khatmaPct}%` }} />
            </div>
            <small className="muted">{n(khatmaPct)}% من الختمة</small>
          </div>
        </Link>

        {week && (
          <section className="card q-week-card">
            <h3 className="w-section-title">
              آخر 7 أيام <span>{n(week.totalPages)} صفحة</span>
            </h3>
            <div className="w-week-bars">
              {week.days.map((d) => {
                const p = week.dailyGoalPages ? Math.min(100, Math.round((d.pages / week.dailyGoalPages) * 100)) : 0;
                return (
                  <div key={d.date} className="w-week-col" title={`${n(d.pages)} صفحة`}>
                    <div className="w-week-track">
                      <span style={{ height: `${d.pages ? Math.max(8, p) : 0}%` }} />
                    </div>
                    <small>{new Date(d.date + "T00:00:00").toLocaleDateString(format.locale, { weekday: "short" })}</small>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>

      {/* ============ التبويبات ============ */}
      <div className="filter-chips w-tabs">
        {(
          [
            ["surahs", "📜 السور"],
            ["juz", "📚 الأجزاء"],
            ["wird", "✍️ تسجيل الورد"],
          ] as [Tab, string][]
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            className={`chip ${tab === value ? "selected" : ""}`}
            onClick={() => setParams({ tab: value })}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "surahs" && (
        <section className="card">
          <input
            className="q-search"
            placeholder="دوّر على سورة بالاسم أو الرقم"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="q-surah-grid">
            {filtered.map((s) => (
              <Link key={s.number} to={`/quran/page/${s.startPage}`} className="q-surah-card">
                <span className="q-surah-num">{n(s.number)}</span>
                <div>
                  <strong>{s.name}</strong>
                  <small>
                    {s.isMeccan ? "مكية" : "مدنية"} · {n(s.ayahCount)} آية
                  </small>
                </div>
                <span className="q-surah-page">ص {n(s.startPage)}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {tab === "juz" && (
        <section className="card">
          <div className="q-juz-grid">
            {juz.map((j) => {
              const s = surahs.find((x) => x.number === j.surah);
              return (
                <Link key={j.juz} to={`/quran/page/${j.page}`} className="q-juz-card">
                  <strong>الجزء {n(j.juz)}</strong>
                  <small>
                    {s ? `${s.name} ${n(j.ayah)}` : ""} · ص {n(j.page)}
                  </small>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {tab === "wird" && (
        <WirdSection today={today} lastPage={lastPage} day={day} onChanged={loadMine} />
      )}
    </div>
  );
};

// ================== تسجيل الورد ==================

const WirdSection = ({
  today,
  lastPage,
  day,
  onChanged,
}: {
  today: Date;
  lastPage: number;
  day: QuranDayDto | null;
  onChanged: () => void;
}) => {
  const { format } = useSettings();
  const n = format.number;
  const [editing, setEditing] = useState<QuranLogDto | null>(null);

  return (
    <div className="w-two-cols">
      <div className="w-col-side">
        <LogForm
          key={editing?.id ?? `new-${lastPage}`}
          today={today}
          initial={editing}
          defaultFrom={lastPage}
          onDone={() => {
            setEditing(null);
            onChanged();
          }}
          onCancel={editing ? () => setEditing(null) : undefined}
        />
      </div>

      <section className="card w-col-main">
        <h3 className="w-section-title">
          تسجيلات النهارده <span>{n(day?.totalPages ?? 0)} صفحة</span>
        </h3>
        {!day || day.logs.length === 0 ? (
          <p className="muted">لسه مسجلتش ورد النهارده.</p>
        ) : (
          <ul className="w-admin-list">
            {day.logs.map((l) => (
              <li key={l.id}>
                <span className="w-admin-num">{QURAN_LOG_TYPES.find((t) => t.value === l.type)?.icon}</span>
                <div style={{ flex: 1 }}>
                  <strong>
                    {quranLogTypeLabel(l.type)}: من صفحة {n(l.fromPage)} لـ {n(l.toPage)}
                  </strong>
                  <small>
                    {n(l.pages)} صفحة{l.notes ? ` · ${l.notes}` : ""}
                  </small>
                </div>
                <button type="button" className="w-edit-btn" onClick={() => setEditing(l)} title="تعديل">
                  ✎
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};

const LogForm = ({
  today,
  initial,
  defaultFrom,
  onDone,
  onCancel,
}: {
  today: Date;
  initial: QuranLogDto | null;
  defaultFrom: number;
  onDone: () => void;
  onCancel?: () => void;
}) => {
  const [type, setType] = useState<QuranLogType>(initial?.type ?? "Reading");
  const [from, setFrom] = useState(initial?.fromPage ?? defaultFrom);
  const [to, setTo] = useState(initial?.toPage ?? defaultFrom);
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    const dto: QuranLogInputDto = {
      date: initial?.date ?? formatDateOnly(today),
      type,
      fromPage: clampPage(Math.min(from, to)),
      toPage: clampPage(Math.max(from, to)),
      notes: notes.trim() || null,
    };
    setSaving(true);
    try {
      const res = initial ? await QuranLogServices.update(initial.id, dto) : await QuranLogServices.add(dto);
      toast.success(res.message);
      onDone();
    } catch (err) {
      toast.error(getErrorMessage(err, "تعذر حفظ الورد"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="card habit-form" onSubmit={submit}>
      <h3 className="w-section-title">{initial ? "✎ تعديل التسجيل" : "➕ سجّل ورد"}</h3>

      <div className="filter-chips">
        {QURAN_LOG_TYPES.map((t) => (
          <button
            key={t.value}
            type="button"
            className={`chip ${type === t.value ? "selected" : ""}`}
            onClick={() => setType(t.value)}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      <div className="field-row">
        <label className="field">
          <span className="field-label">من صفحة</span>
          <input type="number" min={1} max={TOTAL_PAGES} value={from} onChange={(e) => setFrom(Number(e.target.value))} />
        </label>
        <label className="field">
          <span className="field-label">لحد صفحة</span>
          <input type="number" min={1} max={TOTAL_PAGES} value={to} onChange={(e) => setTo(Number(e.target.value))} />
        </label>
      </div>

      <label className="field">
        <span className="field-label">
          ملاحظات <span className="optional">(اختياري)</span>
        </span>
        <input type="text" value={notes} maxLength={300} onChange={(e) => setNotes(e.target.value)} />
      </label>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? "جاري الحفظ..." : initial ? "حفظ التعديل" : `تسجيل ${Math.abs(to - from) + 1} صفحة`}
        </button>
        {onCancel && (
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            إلغاء
          </button>
        )}
      </div>
    </form>
  );
};

export default QuranPage;
