import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  ArrowLeft,
  BarChart2,
  BookOpen,
  Calendar,
  CheckSquare,
  Flame,
  Lightbulb,
  Plus,
  RefreshCw,
  RotateCcw,
  Settings,
  Trophy,
  Zap,
} from "lucide-react";
import { PrayerTimesCompact } from "../Components/prayer/PrayerTimes";
import { useSettings } from "../Context/SettingsContext";
import {
  DailySummaryDto,
  HabitsOverviewDto,
} from "../interfaces/Habit";
import { TaskDaySummaryDto, TaskResponseDto } from "../interfaces/Task";
import { PrayerDayDto } from "../interfaces/Prayer";
import { AzkarSummaryDto } from "../interfaces/Azkar";
import { PrayerLogServices } from "../Services/PrayerServices";
import { QuranServices } from "../Services/QuranServices";
import { QuranProgressDto, QuranSurahDto } from "../interfaces/Quran";
import { surahForPage } from "../Utils/quran";
import { AzkarLogServices } from "../Services/AzkarServices";
import {
  azkarCategoryIcon,
  azkarCategoryLabel,
  currentAzkarCategory,
} from "../Utils/worship";
import HabitServices from "../Services/HabitServices";
import TaskServices from "../Services/TaskServices";
import { getErrorMessage } from "../Utils/apiError";
import { formatDateOnly } from "../Utils/DateFormat";
import { CATEGORY_OPTIONS } from "../Utils/Habits";
import "../assets/styles/dashboard.css";
import { quotes } from "../Utils/Quotes";

// ============ أدوات مساعدة ============

const addDays = (d: Date, days: number) => {
  const copy = new Date(d);
  copy.setDate(copy.getDate() + days);
  return copy;
};

/** نسبة صحيحة من 0 لـ 100 */
const percent = (part: number, total: number) =>
  total > 0 ? Math.min(100, Math.max(0, Math.round((part / total) * 100))) : 0;

const ringStyle = (value: number): React.CSSProperties =>
  ({
    "--progress": `${Math.min(100, Math.max(0, value))}%`,
  }) as React.CSSProperties;

function motivation(pct: number, total: number) {
  if (total === 0) return "ضيف عاداتك وابدأ رحلتك النهارده";
  if (pct === 100) return "ما شاء الله! خلصت كل حاجة النهارده 🎉";
  if (pct >= 70) return "ممتاز! استمر في عطائك";
  if (pct >= 40) return "بداية كويسة، كمّل للآخر";
  if (pct > 0) return "خطوة خطوة، أنت على الطريق";
  return "لسه اليوم في أوله، يلا نبدأ";
}

/** أذكار بتتغير كل يوم في الكارت */
const DAILY_ZIKR = [
  ["سبحان الله وبحمده", "سبحان الله العظيم"],
  ["لا إله إلا الله وحده لا شريك له", "له الملك وله الحمد"],
  ["أستغفر الله العظيم", "وأتوب إليه"],
  ["اللهم صلِّ وسلم", "على نبينا محمد"],
  ["لا حول ولا قوة", "إلا بالله العلي العظيم"],
  ["الحمد لله", "حمداً كثيراً طيباً مباركاً فيه"],
  ["حسبي الله لا إله إلا هو", "عليه توكلت وهو رب العرش العظيم"],
];

interface WeekDayStat {
  date: Date;
  completed: number;
  total: number;
}

// ============ الصفحة ============

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { settings, format } = useSettings();
  // جملة واحدة للزيارة دي، مش كل render (كانت بتتغير مع أي تحديث للصفحة)
  const [quote] = useState(() => quotes[Math.floor(Math.random() * quotes.length)]);

  // "النهارده" حسب المنطقة الزمنية في إعدادات المستخدم
  const todayKey = format.today().toDateString();
  const today = useMemo(() => new Date(todayKey), [todayKey]);

  const [summary, setSummary] = useState<DailySummaryDto | null>(null);
  const [week, setWeek] = useState<WeekDayStat[]>([]);
  const [overview, setOverview] = useState<HabitsOverviewDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [taskDay, setTaskDay] = useState<TaskDaySummaryDto | null>(null);
  const [newTask, setNewTask] = useState("");
  const [addingTask, setAddingTask] = useState(false);
  const [prayerDay, setPrayerDay] = useState<PrayerDayDto | null>(null);
  const [azkarSummary, setAzkarSummary] = useState<AzkarSummaryDto | null>(null);
  const [quranProgress, setQuranProgress] = useState<QuranProgressDto | null>(null);
  const [surahs, setSurahs] = useState<QuranSurahDto[]>([]);

  const load = useCallback(async () => {
    setFailed(false);
    try {
      const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
      const [dailies, stats, tasks, taskRange, prayers, prayerRange, azkar, quran] =
        await Promise.all([
          Promise.all(days.map((d) => HabitServices.getDailyHabits(d))),
          HabitServices.getStats({ asOf: formatDateOnly(today) }).catch(
            () => null,
          ),
          TaskServices.getDay(today).catch(() => null),
          TaskServices.getRange(days[0], today).catch(() => null),
          PrayerLogServices.getDay(today).catch(() => null),
          PrayerLogServices.getRange(days[0], today).catch(() => null),
          AzkarLogServices.getSummary(today).catch(() => null),
          QuranServices.getProgress(today).catch(() => null),
        ]);

      const taskByDate = new Map(
        (taskRange?.days ?? []).map((d) => [d.date, d]),
      );
      // الفروض الخمسة بتدخل في إنجاز كل يوم
      const prayerByDate = new Map(
        (prayerRange?.days ?? []).map((d) => [d.date, d]),
      );
      const fardPerDay = prayerRange?.fardTotal ?? 0;
      setSummary(dailies[dailies.length - 1]);
      setWeek(
        dailies.map((s, i) => {
          const key = formatDateOnly(days[i]);
          const t = taskByDate.get(key);
          const p = prayerByDate.get(key);
          return {
            date: days[i],
            completed: s.completed + (t?.done ?? 0) + (p?.fardDone ?? 0),
            total: s.total + (t?.total ?? 0) + fardPerDay,
          };
        }),
      );
      setOverview(stats);
      setTaskDay(tasks);
      setPrayerDay(prayers);
      setAzkarSummary(azkar);
      setQuranProgress(quran);
    } catch (err) {
      setFailed(true);
      toast.error(getErrorMessage(err, "تعذر تحميل بيانات الرئيسية"));
    } finally {
      setLoading(false);
    }
  }, [today]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    QuranServices.getSurahs().then(setSurahs).catch(() => undefined);
  }, []);

  // ============ الحسابات ============

  const items = useMemo(() => summary?.habits ?? [], [summary]);
  const byCategory = (category: string) =>
    items.filter((i) => i.habit.category === category);

  // العادات
  const total = summary?.total ?? 0;
  const completed = summary?.completed ?? 0;

  // المهام
  const todayTasks = taskDay?.tasks ?? [];
  const tasksTotal = taskDay?.total ?? 0;
  const tasksDone = taskDay?.done ?? 0;
  const pendingTasks = todayTasks.filter((t) => !t.isDone);
  const tasksPct = percent(tasksDone, tasksTotal);

  // القرآن (من موديول القرآن)
  const quranGoal = quranProgress?.dailyGoalPages ?? 0;
  const quranToday = quranProgress?.todayPages ?? 0;
  const quranPct = percent(quranToday, quranGoal);
  const quranLastPage = quranProgress?.lastPage ?? 1;
  const quranSurah = surahForPage(surahs, quranLastPage);
  const quranGoalDone = quranGoal > 0 && quranToday >= quranGoal ? 1 : 0;

  // الصلوات (من جدول PrayerLogs): الفروض بس
  const fardTotal = prayerDay?.fardTotal ?? 0;
  const fardDone = prayerDay?.fardDone ?? 0;

  // إنجاز اليوم = العادات + المهام + الفروض + ورد القرآن (بند واحد)
  const allTotal = total + tasksTotal + fardTotal + (quranGoal > 0 ? 1 : 0);
  const allDone = completed + tasksDone + fardDone + quranGoalDone;
  const achievementPct = percent(allDone, allTotal);

  // الأذكار (من جدول AzkarLogs): أذكار الوقت الحالي (صباح/مساء/نوم)
  const azkarNow = currentAzkarCategory(settings);
  const azkarCurrent = azkarSummary?.categories.find(
    (c) => c.category === azkarNow,
  );
  const azkarTotal = azkarCurrent?.total ?? 0;
  const azkarDone = azkarCurrent?.completed ?? 0;
  const azkarPct = percent(azkarDone, azkarTotal);
  const zikr = DAILY_ZIKR[today.getDay() % DAILY_ZIKR.length];

  const bestStreak = items.reduce(
    (max, i) => Math.max(max, i.currentStreak),
    0,
  );

  const categoryRows = CATEGORY_OPTIONS.map((c) => {
    const list = byCategory(c.value);
    const done = list.filter((i) => i.isCompleted).length;
    return { ...c, total: list.length, done, pct: percent(done, list.length) };
  }).filter((c) => c.total > 0);

  const weekMax = Math.max(1, ...week.map((d) => d.total));
  const weekPct = percent(
    week.reduce((s, d) => s + d.completed, 0),
    week.reduce((s, d) => s + d.total, 0),
  );

  const topHabits = useMemo(
    () =>
      [...(overview?.habits ?? [])]
        .filter((h) => h.scheduledDays > 0)
        .sort((a, b) => b.completionRate - a.completionRate)
        .slice(0, 5),
    [overview],
  );
  const longestStreak = (overview?.habits ?? []).reduce(
    (m, h) => Math.max(m, h.longestStreak),
    0,
  );
  const totalCompleted30 = (overview?.habits ?? []).reduce(
    (s, h) => s + h.completedDays,
    0,
  );

  // ============ التواريخ ============

  const gregorianDate = format.date(today, {
    weekday: true,
    gregorianOnly: true,
  });
  const hijriDate = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(`${format.locale}-ca-islamic-umalqura`, {
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(addDays(today, settings.hijriAdjustment ?? 0));
    } catch {
      return "";
    }
  }, [format.locale, today, settings.hijriAdjustment]);

  const n = (value: number) => format.number(value);
  const dayShort = (d: Date) => {
    try {
      return new Intl.DateTimeFormat(format.locale, {
        weekday: "short",
      }).format(d);
    } catch {
      return "";
    }
  };

  // ============ تسجيل سريع من الرئيسية ============

  const toggleTask = async (task: TaskResponseDto) => {
    setSavingId(-task.id);
    try {
      await TaskServices.toggle(task.id, !task.isDone);
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err, "تعذر تحديث المهمة"));
    } finally {
      setSavingId(null);
    }
  };

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTask.trim();
    if (!title || addingTask) return;
    setAddingTask(true);
    try {
      await TaskServices.add({
        title,
        priority: "Normal",
        date: formatDateOnly(today),
      });
      setNewTask("");
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err, "تعذر إضافة المهمة"));
    } finally {
      setAddingTask(false);
    }
  };

  const value = (v: number | string) => (loading ? "…" : v);

  return (
    <div className={`page dashboard ${loading ? "is-loading" : ""}`}>
      {/* ============ البانر ============ */}
      <section className="dashboardBg">
        <div className="banner-overlay">
          <div className="banner-date">
            <div className="date-row">
              <Calendar size={16} />
              <span>{gregorianDate}</span>
            </div>
            {hijriDate && (
              <div className="date-row hijri">
                <span>🌙 {hijriDate}</span>
              </div>
            )}
            {!loading && allTotal > 0 && (
              <div className="banner-chip">
                {n(allDone)} من {n(allTotal)} اتعملوا النهارده
              </div>
            )}
          </div>

          <blockquote className="banner-quote" title={quote}>
            <p>{quote}</p>
          </blockquote>
        </div>
      </section>

      {failed && (
        <div className="dash-alert">
          <span>حصلت مشكلة في تحميل البيانات.</span>
          <button
            type="button"
            className="pill-btn"
            onClick={() => {
              setLoading(true);
              load();
            }}
          >
            <RefreshCw size={13} />
            <span>إعادة المحاولة</span>
          </button>
        </div>
      )}

      {/* ============ الصف الأول ============ */}
      <div className="grid-row-3">
        {/* الورد القرآني (من موديول القرآن): صفحات النهارده من الورد + العلامة */}
        <div className="dash-card quran-card">
          <div className="card-header">
            <BookOpen size={18} className="icon-brown" />
            <h4>الورد القرآني</h4>
            {quranGoal > 0 && (
              <span className="header-badge">
                {n(quranToday)} / {n(quranGoal)} صفحة
              </span>
            )}
          </div>
          <div className="quran-progress-body">
            <div className="circular-progress big" style={ringStyle(quranPct)}>
              <span>{value(`${n(quranPct)}%`)}</span>
            </div>
            <div className="quran-item-info">
              <span className="item-title">
                {quranToday >= quranGoal && quranGoal > 0
                  ? "خلصت وردك النهارده 🎉"
                  : `فاضل ${n(Math.max(0, quranGoal - quranToday))} صفحة`}
              </span>
              <small>
                🔖 وقفت عند صفحة {n(quranLastPage)}
                {quranSurah && ` · سورة ${quranSurah.name}`}
              </small>
            </div>
          </div>
          <div className="card-footer-center">
            <button
              type="button"
              className="pill-btn"
              onClick={() => navigate(`/quran/page/${quranLastPage}`)}
            >
              <span>متابعة القراءة</span>
              <ArrowLeft size={13} />
            </button>
            <button
              type="button"
              className="pill-btn"
              onClick={() => navigate("/quran?tab=wird")}
            >
              <span>سجّل ورد</span>
            </button>
          </div>
        </div>

        {/* مواقيت الصلاة */}
        <div className="dash-card prayer-wrapper-card">
          <div className="card-header">
            <span aria-hidden>🕌</span>
            <h4>مواقيت الصلاة</h4>
            {fardTotal > 0 && (
              <span className="header-badge">
                صليت {n(fardDone)} / {n(fardTotal)}
              </span>
            )}
          </div>
          <PrayerTimesCompact />
          <div className="card-footer-center">
            <button
              type="button"
              className="pill-btn"
              onClick={() => navigate("/prayers")}
            >
              <span>سجّل صلاتك</span>
              <ArrowLeft size={13} />
            </button>
          </div>
        </div>

        {/* إنجاز اليوم */}
        <div className="dash-card achievement-card">
          <div className="card-header">
            <Trophy size={18} className="icon-gold" />
            <h4>إنجاز اليوم</h4>
          </div>
          <div className="achievement-body">
            <div
              className="circular-progress big"
              style={ringStyle(achievementPct)}
            >
              <span>{value(`${n(achievementPct)}%`)}</span>
            </div>

            <div className="achievement-info">
              <div className="completed-badge">
                <span className="check-circle">✓</span>
                <span>
                  {value(n(allDone))} من {value(n(allTotal))} مكتملة
                </span>
              </div>
              <div className="split-lines">
                <span>
                  <RotateCcw size={12} /> العادات {n(completed)}/{n(total)}
                </span>
                <span>
                  <CheckSquare size={12} /> المهام {n(tasksDone)}/
                  {n(tasksTotal)}
                </span>
                {fardTotal > 0 && (
                  <span>
                    🕌 الفروض {n(fardDone)}/{n(fardTotal)}
                  </span>
                )}
              </div>
              <p className="motivation-text">
                {loading ? "…" : motivation(achievementPct, allTotal)}
              </p>
              {bestStreak > 0 && (
                <p className="streak-text">
                  <Flame size={13} /> أطول سلسلة حالية {n(bestStreak)} يوم
                </p>
              )}
            </div>
          </div>

          {/* آخر 7 أيام */}
          <div className="week-chart" aria-label="الإنجاز في آخر 7 أيام">
            {week.map((d) => {
              const pct = percent(d.completed, d.total);
              const isToday = d.date.toDateString() === today.toDateString();
              return (
                <div
                  key={d.date.toDateString()}
                  className={`week-col ${isToday ? "today" : ""}`}
                  title={`${format.date(d.date, { gregorianOnly: true })}: ${n(d.completed)} من ${n(d.total)} (${n(pct)}%)`}
                >
                  <div className="week-track">
                    <span
                      className="week-bar"
                      style={{
                        height: `${d.total ? Math.max(6, pct) : 0}%`,
                        opacity: d.total / weekMax > 0 ? 1 : 0.3,
                      }}
                    />
                  </div>
                  <small>{dayShort(d.date)}</small>
                </div>
              );
            })}
          </div>
          {week.length > 0 && (
            <p className="week-caption">متوسط الأسبوع {n(weekPct)}%</p>
          )}
        </div>
      </div>

      {/* ============ الصف الثاني ============ */}
      <div className="grid-row-3">
        {/* الأذكار */}
        <div className="dash-card azkar-card">
          <div className="card-header">
            <span aria-hidden>🤲</span>
            <h4>أذكاري اليوم</h4>
          </div>
          <div className="azkar-body">
            <div className="sebha-box" role="img" aria-label="مسبحة" />
            <div className="azkar-text">
              <p className="zikr-main">{zikr[0]}</p>
              <p className="zikr-sub">{zikr[1]}</p>
              {azkarTotal > 0 ? (
                <>
                  <span className="zikr-count">
                    {azkarCategoryIcon(azkarNow)} {azkarCategoryLabel(azkarNow)}:{" "}
                    {n(azkarDone)} من {n(azkarTotal)} · {n(azkarPct)}%
                  </span>
                  <div className="line-progress">
                    <span style={{ width: `${azkarPct}%` }} />
                  </div>
                </>
              ) : (
                !loading && (
                  <span className="zikr-count">مفيش أذكار للوقت ده</span>
                )
              )}
              <div className="azkar-actions">
                <button
                  type="button"
                  className="pill-btn"
                  onClick={() => navigate(`/azkar?category=${azkarNow}`)}
                >
                  <span>{azkarDone >= azkarTotal && azkarTotal > 0 ? "المزيد" : "كمّل أذكارك"}</span>
                  <ArrowLeft size={13} />
                </button>
                <button
                  type="button"
                  className="pill-btn"
                  onClick={() => navigate("/azkar/tasbeeh")}
                >
                  <span>📿 السبحة</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* مهام اليوم (جدول المهام، مختلف عن العادات) */}
        <div className="dash-card list-card">
          <div className="card-header">
            <CheckSquare size={18} className="icon-green" />
            <h4>مهام اليوم</h4>
            {tasksTotal > 0 && (
              <span className="header-badge">
                {n(tasksDone)}/{n(tasksTotal)} · {n(tasksPct)}%
              </span>
            )}
          </div>

          <form className="quick-add" onSubmit={addTask}>
            <input
              value={newTask}
              onChange={(e) => setNewTask(e.target.value)}
              placeholder="أضف مهمة للنهارده..."
              maxLength={150}
              disabled={addingTask || !taskDay}
            />
            <button
              type="submit"
              aria-label="إضافة"
              disabled={addingTask || !newTask.trim()}
            >
              <Plus size={16} />
            </button>
          </form>

          <div className="items-list">
            {!loading && !taskDay && (
              <p className="empty-text">
                جدول المهام مش متاح (اتأكد إن الـ API شغال).
              </p>
            )}
            {!loading && taskDay && tasksTotal === 0 && (
              <p className="empty-text">اكتب الحاجات اللي وراك النهارده.</p>
            )}
            {!loading && tasksTotal > 0 && pendingTasks.length === 0 && (
              <p className="empty-text success">خلصت كل مهام النهارده 🎉</p>
            )}
            {[...pendingTasks, ...todayTasks.filter((t) => t.isDone)]
              .slice(0, 5)
              .map((task) => (
                <div
                  key={task.id}
                  className={`list-item ${task.isDone ? "done" : ""} prio-${task.priority}`}
                >
                  <span className="item-title">{task.title}</span>
                  {task.dueTime && (
                    <small className="item-time">
                      {format.time(task.dueTime)}
                    </small>
                  )}
                  <button
                    type="button"
                    className={`status-dot ${task.isDone ? "checked" : ""}`}
                    title={task.isDone ? "رجّعها" : "تمت"}
                    aria-label={
                      task.isDone
                        ? `إلغاء إكمال ${task.title}`
                        : `تسجيل ${task.title} كمكتملة`
                    }
                    disabled={savingId === -task.id}
                    onClick={() => toggleTask(task)}
                  >
                    {task.isDone ? "✓" : ""}
                  </button>
                </div>
              ))}
          </div>

          <div className="card-footer-center">
            <button
              type="button"
              className="pill-btn"
              onClick={() => navigate("/tasks")}
            >
              <span>
                {tasksTotal > 5 ? `كل المهام (${n(tasksTotal)})` : "كل المهام"}
              </span>
              <ArrowLeft size={13} />
            </button>
          </div>
        </div>

        {/* العادات حسب التصنيف */}
        <div className="dash-card list-card">
          <div className="card-header">
            <RotateCcw size={18} className="icon-green" />
            <h4>عاداتي اليومية</h4>
          </div>

          <div className="items-list">
            {!loading && categoryRows.length === 0 && (
              <EmptyCard
                text="لسه ما ضفتش عادات"
                to="/habits/new"
                action="أضف أول عادة"
              />
            )}
            {categoryRows.map((c) => (
              <Link
                key={c.value}
                to={`/habits?category=${c.value}`}
                className={`category-row ${c.pct === 100 ? "done" : ""}`}
              >
                <div className="category-top">
                  <span>
                    <span aria-hidden>{c.icon}</span> {c.label}
                  </span>
                  <strong>
                    {n(c.done)} / {n(c.total)}
                  </strong>
                </div>
                <div className="line-progress">
                  <span style={{ width: `${c.pct}%` }} />
                </div>
              </Link>
            ))}
          </div>

          <div className="card-footer-center">
            <span className="star-note">
              ⭐ {n(completed)} من {n(total)} عادة مكتملة
            </span>
          </div>
        </div>
      </div>

      {/* ============ الصف الثالث ============ */}
      <div className="grid-row-bottom">
        {/* أداء آخر 30 يوم */}
        <div className="dash-card stats-card">
          <div className="card-header">
            <BarChart2 size={18} className="icon-green" />
            <h4>أداء آخر 30 يوم</h4>
          </div>

          {!loading && !overview ? (
            <p className="empty-text">الإحصائيات مش متاحة دلوقتي.</p>
          ) : (
            <div className="stats-body">
              <div className="stats-summary">
                <div
                  className="circular-progress big"
                  style={ringStyle(
                    Number(overview?.overallCompletionRate) || 0,
                  )}
                >
                  <span>
                    {value(
                      `${n(Math.round(Number(overview?.overallCompletionRate) || 0))}%`,
                    )}
                  </span>
                </div>
                <div className="stat-tiles">
                  <div className="stat-tile">
                    <strong>{value(n(totalCompleted30))}</strong>
                    <span>مرة إنجاز</span>
                  </div>
                  <div className="stat-tile">
                    <strong>{value(n(longestStreak))}</strong>
                    <span>أطول سلسلة</span>
                  </div>
                  <div className="stat-tile">
                    <strong>{value(n(overview?.habits.length ?? 0))}</strong>
                    <span>عادة نشطة</span>
                  </div>
                </div>
              </div>

              <ul className="top-habits">
                {topHabits.map((h) => (
                  <li key={h.habitId}>
                    <div className="category-top">
                      <span className="item-title">{h.title}</span>
                      <strong>{n(Math.round(h.completionRate))}%</strong>
                    </div>
                    <div className="line-progress">
                      <span
                        style={{ width: `${Math.min(100, h.completionRate)}%` }}
                      />
                    </div>
                  </li>
                ))}
                {!loading && topHabits.length === 0 && (
                  <p className="empty-text">لسه مفيش سجلات كفاية.</p>
                )}
              </ul>
            </div>
          )}
        </div>

        {/* إجراءات سريعة */}
        <div className="dash-card quick-actions-card">
          <div className="card-header">
            <Zap size={18} className="icon-gold" />
            <h4>إجراءات سريعة</h4>
          </div>
          <div className="actions-grid">
            <Link to="/habits/new" className="action-box">
              <Plus size={18} />
              <span>إضافة عادة</span>
            </Link>
            <Link to="/tasks" className="action-box">
              <CheckSquare size={18} />
              <span>مهام اليوم</span>
            </Link>
            <Link to="/day" className="action-box">
              <RotateCcw size={18} />
              <span>سجّل عاداتك</span>
            </Link>
            <Link to="/prayers" className="action-box">
              <span aria-hidden>🕌</span>
              <span>سجّل صلاتك</span>
            </Link>
            <Link to="/azkar/tasbeeh" className="action-box">
              <span aria-hidden>📿</span>
              <span>السبحة</span>
            </Link>
            <Link to="/profile?tab=settings" className="action-box">
              <Settings size={18} />
              <span>الإعدادات</span>
            </Link>
          </div>
        </div>
      </div>

      {/* ============ معلومة ============ */}
      <div className="dash-card info-card">
        <div className="card-header">
          <Lightbulb size={18} className="icon-gold" />
          <h4>ما الفرق بين المهام والعادات اليومية؟</h4>
        </div>
        <div className="info-grid">
          <div className="info-col">
            <h5>
              <CheckSquare size={15} className="icon-green" /> المهام
            </h5>
            <p>
              أعمال محددة تتعمل مرة واحدة أو في وقت معين، زي إنهاء تقرير أو حضور
              اجتماع.
            </p>
          </div>
          <div className="info-col border-right">
            <h5>
              <RotateCcw size={15} className="icon-green" /> العادات اليومية
            </h5>
            <p>
              سلوكيات بنكررها بانتظام لتحسين حياتنا، زي شرب المية وقراءة القرآن
              كل يوم.
            </p>
          </div>
          <div className="quote-box">
            <p>"الالتزام بالخطوات الصغيرة"</p>
            <strong>يصنع فرقاً كبيراً</strong>
          </div>
        </div>
      </div>
    </div>
  );
};

const EmptyCard = ({
  text,
  to,
  action,
}: {
  text: string;
  to: string;
  action: string;
}) => (
  <div className="empty-card">
    <p>{text}</p>
    <Link to={to} className="pill-btn">
      <Plus size={13} />
      <span>{action}</span>
    </Link>
  </div>
);

export default Dashboard;
