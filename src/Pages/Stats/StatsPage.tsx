import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { ArrowDown, ArrowUp, BarChart3, Minus, Table2 } from "lucide-react";
import { BarList, ColumnChart, Heatmap, LineChart } from "../../Components/stats/charts";
import { useSettings } from "../../Context/SettingsContext";
import { StatsDto, StatsPeriod } from "../../interfaces/Stats";
import { PRIORITY_OPTIONS } from "../../interfaces/Task";
import { StatsServices } from "../../Services/StatsServices";
import { getErrorMessage } from "../../Utils/apiError";
import { categoryIcon } from "../../Utils/Habits";
import { GOAL_DURATIONS } from "../../Utils/planner";
import { bucketize, delta, granularityOf, PERIODS, rate } from "../../Utils/stats";
import { useToday } from "../../Utils/useToday";
import { azkarCategoryLabel, slotIcon } from "../../Utils/worship";
import "../../assets/styles/habits.css";
import "../../assets/styles/stats.css";

const WEEKDAYS = ["سبت", "أحد", "اثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة"];

/** ألوان السلاسل (أول 3 من الباليتة المختبرة لعمى الألوان) — متعرفة في stats.css */
const S1 = "var(--st-s1)"; // المهام
const S2 = "var(--st-s2)"; // العادات
const S3 = "var(--st-s3)"; // الصلوات

/**
 * إحصائياتي: تحليل وتطور عبر الزمن (مش تكرار للرئيسية).
 * فلتر الفترة فوق، وكل الأرقام بتتقارن بالفترة اللي قبلها.
 */
const StatsPage = () => {
  const { format } = useSettings();
  const n = format.number;
  const today = useToday();
  const [params, setParams] = useSearchParams();
  const period = (params.get("period") as StatsPeriod) || "Month";

  const [stats, setStats] = useState<StatsDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [showTable, setShowTable] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    StatsServices.get(period, today)
      .then((s) => !cancelled && setStats(s))
      .catch((err) => toast.error(getErrorMessage(err, "تعذر تحميل الإحصائيات")))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [period, today]);

  const buckets = useMemo(
    () => (stats ? bucketize(stats.days, granularityOf(stats.period), format.locale) : []),
    [stats, format.locale],
  );

  const pct = (v: number) => `${n(Math.round(v))}%`;

  // الفترات الطويلة (3 شهور / سنة): خريطة الالتزام بعرض الكارت كله
  const longPeriod = (stats?.days.length ?? 0) > 120;
  const heatmap = stats ? (
    <div>
      <h3 className="st-h3">سجل الالتزام اليومي</h3>
      <Heatmap
        weekdayLabels={WEEKDAYS}
        days={stats.days.map((d) => {
          const v = rate(d.habitsDone, d.habitsScheduled);
          return {
            date: d.date,
            value: v,
            title: `${format.date(d.date, { gregorianOnly: true })}: ${
              v == null ? "مفيش عادات" : `${n(d.habitsDone)} من ${n(d.habitsScheduled)} (${n(v)}%)`
            }`,
          };
        })}
      />
    </div>
  ) : null;
  const periodInfo = PERIODS.find((p) => p.value === period)!;

  return (
    <div className="page st-page">
      <header className="page-header">
        <div>
          <h1>
            <BarChart3 size={24} className="st-title-icon" /> إحصائياتي
          </h1>
          <p className="muted">
            {stats
              ? `${format.date(stats.from, { gregorianOnly: true })} ← ${format.date(stats.to, { gregorianOnly: true })}`
              : "تحليل أدائك وتطوره مع الوقت"}
          </p>
        </div>
      </header>

      {/* فلتر الفترة */}
      <div className="st-filter" role="tablist" aria-label="الفترة">
        {PERIODS.map((p) => (
          <button
            key={p.value}
            type="button"
            role="tab"
            aria-selected={period === p.value}
            className={period === p.value ? "selected" : ""}
            onClick={() => setParams({ period: p.value })}
          >
            {p.label}
          </button>
        ))}
      </div>

      {!stats ? (
        <p className="muted">جاري التحميل...</p>
      ) : (
        <div className={`st-body ${loading ? "loading" : ""}`}>
          {/* ================== 1) ملخص الأداء ================== */}
          <section className="card st-section">
            <h2 className="st-h2">ملخص الأداء</h2>
            <div className="st-kpis">
              <Kpi
                label="نسبة الإنجاز"
                value={pct(stats.summary.completionRate)}
                d={delta(stats.summary.completionRate, stats.prevSummary.completionRate)}
                unit="%"
                prev={periodInfo.prevLabel}
                n={n}
              />
              <Kpi
                label="مهام مكتملة"
                value={n(stats.summary.tasksDone)}
                d={delta(stats.summary.tasksDone, stats.prevSummary.tasksDone)}
                prev={periodInfo.prevLabel}
                n={n}
              />
              <Kpi
                label="عادات منتظم عليها"
                value={`${n(stats.summary.consistentHabits)} / ${n(stats.summary.trackedHabits)}`}
                hint="التزام 80% أو أكتر"
                d={delta(stats.summary.consistentHabits, stats.prevSummary.consistentHabits)}
                prev={periodInfo.prevLabel}
                n={n}
              />
              <Kpi
                label="أيام نشطة"
                value={`${n(stats.summary.activeDays)} / ${n(stats.summary.totalDays)}`}
                d={delta(stats.summary.activeDays, stats.prevSummary.activeDays)}
                prev={periodInfo.prevLabel}
                n={n}
              />
            </div>

            <div className="st-subhead">
              <h3>تطور الالتزام</h3>
              <div className="st-legend">
                <span><i style={{ background: S1 }} /> المهام</span>
                <span><i style={{ background: S2 }} /> العادات</span>
                <span><i style={{ background: S3 }} /> الصلوات</span>
              </div>
              <button type="button" className="st-table-btn" onClick={() => setShowTable((s) => !s)} aria-pressed={showTable}>
                {showTable ? <BarChart3 size={15} /> : <Table2 size={15} />} {showTable ? "رسم" : "جدول"}
              </button>
            </div>
            {showTable ? (
              <div className="st-table-wrap">
                <table className="st-table">
                  <thead>
                    <tr>
                      <th>الفترة</th>
                      <th>المهام</th>
                      <th>العادات</th>
                      <th>الصلوات</th>
                    </tr>
                  </thead>
                  <tbody>
                    {buckets.map((b) => (
                      <tr key={b.key}>
                        <td>{b.title}</td>
                        <td>{fmtRate(rate(b.tasksDone, b.tasksTotal), n)}</td>
                        <td>{fmtRate(rate(b.habitsDone, b.habitsScheduled), n)}</td>
                        <td>{fmtRate(rate(b.fardDone, b.fardTotal), n)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <LineChart
                labels={buckets.map((b) => b.label)}
                titles={buckets.map((b) => b.title)}
                format={n}
                series={[
                  { name: "المهام", color: S1, values: buckets.map((b) => rate(b.tasksDone, b.tasksTotal)) },
                  { name: "العادات", color: S2, values: buckets.map((b) => rate(b.habitsDone, b.habitsScheduled)) },
                  { name: "الصلوات", color: S3, values: buckets.map((b) => rate(b.fardDone, b.fardTotal)) },
                ]}
              />
            )}
          </section>

          {/* ================== 2) المهام ================== */}
          <section className="card st-section">
            <h2 className="st-h2">إحصائيات المهام</h2>
            <div className="st-grid-2">
              <div>
                <div className="st-subhead">
                  <h3>المكتملة والمتبقية</h3>
                  <span className="muted st-note">
                    {n(stats.tasks.done)} مكتملة · {n(stats.tasks.remaining)} متبقية
                  </span>
                </div>
                <ColumnChart
                  data={buckets.map((b) => ({ label: b.label, title: b.title, value: b.tasksDone, total: b.tasksTotal }))}
                  color={S1}
                  valueLabel="مكتملة"
                  restLabel="متبقية"
                  format={n}
                />
              </div>
              <div className="st-side">
                <div className="st-rates">
                  <Rate label="معدل الإنجاز الأسبوعي" value={stats.tasks.weeklyRate} hint="آخر 7 أيام" n={n} />
                  <Rate label="معدل الإنجاز الشهري" value={stats.tasks.monthlyRate} hint="آخر 30 يوم" n={n} />
                </div>
                <h3 className="st-h3">حسب الأولوية</h3>
                <BarList
                  color={S1}
                  rows={stats.tasks.byPriority.map((p) => ({
                    key: p.priority,
                    label: PRIORITY_OPTIONS.find((o) => o.value === p.priority)?.label ?? p.priority,
                    value: rate(p.done, p.total) ?? 0,
                    valueText: `${n(p.done)} / ${n(p.total)}`,
                    sub: p.total ? `${n(rate(p.done, p.total) ?? 0)}% اتعملت` : "مفيش مهام",
                  }))}
                />
              </div>
            </div>
          </section>

          {/* ================== 3) العادات ================== */}
          <section className="card st-section">
            <h2 className="st-h2">إحصائيات العادات</h2>
            {stats.habits.length === 0 ? (
              <p className="muted">مفيش عادات مجدولة في الفترة دي.</p>
            ) : (
              <div className={longPeriod ? "st-grid-1" : "st-grid-2"}>
                <div>
                  <h3 className="st-h3">معدل الالتزام بكل عادة</h3>
                  <BarList
                    color={S2}
                    rows={stats.habits.map((h, i) => ({
                      key: String(h.habitId),
                      label: (
                        <>
                          {i < 3 && h.completionRate > 0 && <span className="st-medal">{["🥇", "🥈", "🥉"][i]}</span>}
                          {categoryIcon(h.category)} {h.title}
                        </>
                      ),
                      value: h.completionRate,
                      valueText: pct(h.completionRate),
                      sub: `${n(h.completedDays)} من ${n(h.scheduledDays)} يوم · أطول سلسلة ${n(h.longestStreak)}${
                        h.currentStreak ? ` · 🔥 ${n(h.currentStreak)}` : ""
                      }`,
                      highlight: i < 3 && h.completionRate > 0,
                    }))}
                  />
                </div>
                {!longPeriod && heatmap}
              </div>
            )}
            {stats.habits.length > 0 && longPeriod && <div className="st-heat-wide">{heatmap}</div>}
          </section>

          {/* ================== 4) العبادات ================== */}
          <section className="card st-section">
            <h2 className="st-h2">إحصائيات العبادات</h2>
            <div className="st-grid-3">
              <div>
                <div className="st-subhead">
                  <h3>انتظام الصلوات</h3>
                  <span className="muted st-note">
                    {stats.worship.fardTotal
                      ? `${pct((stats.worship.fardDone / stats.worship.fardTotal) * 100)} · في وقتها ${n(stats.worship.fardOnTime)}`
                      : ""}
                  </span>
                </div>
                {stats.worship.fardTotal === 0 ? (
                  <p className="muted">لسه مفيش صلوات متسجلة.</p>
                ) : (
                  <>
                    <BarList
                      color={S3}
                      rows={stats.worship.byPrayer.map((p) => ({
                        key: p.name,
                        label: `${slotIcon(p.slot)} ${p.name}`,
                        value: rate(p.done, p.total) ?? 0,
                        valueText: `${n(p.done)} / ${n(p.total)}`,
                        sub: `في وقتها ${n(p.onTime)}`,
                      }))}
                    />
                    <p className="st-foot muted">
                      👥 جماعة {n(stats.worship.fardInJamaah)} · سنن ونوافل {n(stats.worship.sunnahDone)}
                    </p>
                  </>
                )}
              </div>

              <div>
                <div className="st-subhead">
                  <h3>تطور قراءة القرآن</h3>
                  <span className="muted st-note">
                    {n(stats.worship.quranPages)} صفحة · {n(stats.worship.quranReadingDays)} يوم قراءة
                  </span>
                </div>
                <ColumnChart
                  data={buckets.map((b) => ({ label: b.label, title: b.title, value: b.quranPages }))}
                  color="var(--accent-gold)"
                  valueLabel="صفحات"
                  height={200}
                  target={
                    granularityOf(stats.period) === "day" && stats.worship.quranDailyGoal
                      ? { value: stats.worship.quranDailyGoal, label: `الورد ${n(stats.worship.quranDailyGoal)}` }
                      : undefined
                  }
                  format={n}
                />
                {stats.worship.quranDailyGoal > 0 && (
                  <p className="st-foot muted">
                    خلصت الورد {n(stats.worship.quranGoalDays)} يوم من {n(stats.summary.totalDays)}
                  </p>
                )}
              </div>

              <div>
                <div className="st-subhead">
                  <h3>الالتزام بالأذكار</h3>
                  {stats.worship.azkarTotalCount > 0 && (
                    <span className="muted st-note">{n(stats.worship.azkarTotalCount)} ذكر متسجل</span>
                  )}
                </div>
                {stats.worship.azkar.every((a) => a.totalDays === 0) ? (
                  <p className="muted">لسه مفيش أذكار متسجلة.</p>
                ) : (
                  <BarList
                    color={S3}
                    rows={stats.worship.azkar.map((a) => ({
                      key: a.category,
                      label: azkarCategoryLabel(a.category),
                      value: a.averageRate,
                      valueText: pct(a.averageRate),
                      sub: `خلصتها كاملة ${n(a.completedDays)} يوم من ${n(a.totalDays)}`,
                    }))}
                  />
                )}
              </div>
            </div>
          </section>

          {/* ================== 5) الأهداف ================== */}
          <section className="card st-section">
            <h2 className="st-h2">إحصائيات الأهداف</h2>
            {stats.goals.total === 0 ? (
              <p className="muted">مفيش أهداف في الفترة دي.</p>
            ) : (
              <div className="st-grid-2">
                <div>
                  <h3 className="st-h3">حالة الأهداف ({n(stats.goals.total)})</h3>
                  <GoalsSplit goals={stats.goals} n={n} />
                </div>
                <div>
                  <h3 className="st-h3">نسبة التحقيق حسب المدة</h3>
                  <BarList
                    rows={GOAL_DURATIONS.map((d) => {
                      const g = stats.goals.byDuration.find((x) => x.duration === d.value);
                      return {
                        key: d.value,
                        label: d.label,
                        value: g?.achievementRate ?? 0,
                        valueText: g && g.total ? pct(g.achievementRate) : "—",
                        sub: g && g.total ? `${n(g.completed)} اتحقق من ${n(g.total)} · ${n(g.active)} شغال` : "مفيش أهداف",
                      };
                    })}
                  />
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};

const fmtRate = (v: number | null, n: (x: number) => string) => (v == null ? "—" : `${n(v)}%`);

// ================== مكونات صغيرة ==================

const Kpi = ({
  label,
  value,
  hint,
  d,
  unit = "",
  prev,
  n,
}: {
  label: string;
  value: string;
  hint?: string;
  d: { diff: number; dir: "up" | "down" | "same" };
  unit?: string;
  prev: string;
  n: (x: number) => string;
}) => (
  <div className="st-kpi">
    <span className="st-kpi-label">{label}</span>
    <strong className="st-kpi-value">{value}</strong>
    <span className={`st-delta ${d.dir}`} title={`مقارنة بـ ${prev}`}>
      {d.dir === "up" ? <ArrowUp size={13} /> : d.dir === "down" ? <ArrowDown size={13} /> : <Minus size={13} />}
      {d.dir === "same" ? "زي الفترة اللي فاتت" : `${n(Math.abs(d.diff))}${unit} عن الفترة اللي فاتت`}
    </span>
    {hint && <small className="muted">{hint}</small>}
  </div>
);

const Rate = ({ label, value, hint, n }: { label: string; value: number; hint: string; n: (x: number) => string }) => (
  <div className="st-rate">
    <span>{label}</span>
    <strong>{n(Math.round(value))}%</strong>
    <div className="st-barlist-track">
      <span style={{ width: `${value}%`, background: S1 }} />
    </div>
    <small className="muted">{hint}</small>
  </div>
);

/** شريط واحد متقسم: اتحقق / شغال / لسه / ماتحققش (+ اسم ورقم لكل جزء) */
const GoalsSplit = ({ goals, n }: { goals: StatsDto["goals"]; n: (x: number) => string }) => {
  const parts = [
    { key: "done", label: "اتحقق", value: goals.completed, cls: "g-done" },
    { key: "prog", label: "قيد التنفيذ", value: goals.inProgress, cls: "g-prog" },
    { key: "pend", label: "لسه مابدأش", value: goals.pending, cls: "g-pend" },
    { key: "fail", label: "ماتحققش / اتلغى", value: goals.failed + goals.cancelled, cls: "g-fail" },
  ].filter((p) => p.value > 0);
  const total = parts.reduce((s, p) => s + p.value, 0) || 1;

  return (
    <div className="st-split">
      <div className="st-split-bar" role="img" aria-label={parts.map((p) => `${p.label} ${p.value}`).join("، ")}>
        {parts.map((p) => (
          <span key={p.key} className={p.cls} style={{ flexGrow: p.value }} title={`${p.label}: ${p.value}`} />
        ))}
      </div>
      <ul className="st-split-legend">
        {parts.map((p) => (
          <li key={p.key}>
            <i className={p.cls} /> {p.label}
            <b>{n(p.value)}</b>
            <small className="muted">{n(Math.round((p.value / total) * 100))}%</small>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default StatsPage;
