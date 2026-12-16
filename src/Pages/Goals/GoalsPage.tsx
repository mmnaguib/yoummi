import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import GoalCard from "../../Components/goals/GoalCard";
import GoalFormModal from "../../Components/goals/GoalFormModal";
import { useSettings } from "../../Context/SettingsContext";
import { GoalDto, GoalDuration, GoalStatus, GoalsSummaryDto, GoalType } from "../../interfaces/Goal";
import { GoalServices } from "../../Services/GoalServices";
import { getErrorMessage } from "../../Utils/apiError";
import { GOAL_DURATIONS, GOAL_TYPES, isGoalActive } from "../../Utils/planner";
import { useToday } from "../../Utils/useToday";
import "../../assets/styles/habits.css";
import "../../assets/styles/worship.css";
import "../../assets/styles/planner.css";

type View = "active" | "done" | "all";

/** أهدافي: أسبوعية / شهرية / سنوية، بنسبة تقدم ومقارنة بالوقت */
const GoalsPage = () => {
  const { format } = useSettings();
  const n = format.number;
  const today = useToday();
  const [params, setParams] = useSearchParams();

  const duration = (params.get("duration") as GoalDuration) || undefined;
  const type = (params.get("type") as GoalType) || undefined;
  const view = (params.get("view") as View) || "active";

  const [goals, setGoals] = useState<GoalDto[]>([]);
  const [summary, setSummary] = useState<GoalsSummaryDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<{ goal: GoalDto | null } | null>(null);

  const setParam = (key: string, value?: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next);
  };

  const load = useCallback(async () => {
    try {
      const [list, sum] = await Promise.all([GoalServices.getAll({ duration, type }), GoalServices.getSummary()]);
      setGoals(list);
      setSummary(sum);
    } catch (err) {
      toast.error(getErrorMessage(err, "تعذر تحميل الأهداف"));
    } finally {
      setLoading(false);
    }
  }, [duration, type]);

  useEffect(() => {
    load();
  }, [load]);

  const shown = useMemo(() => {
    if (view === "active") return goals.filter((g) => isGoalActive(g.status));
    if (view === "done") return goals.filter((g) => !isGoalActive(g.status));
    return goals;
  }, [goals, view]);

  // تحديث كارت واحد من غير ما نعيد تحميل كل حاجة
  const replace = (goal: GoalDto) => {
    setGoals((list) => list.map((g) => (g.id === goal.id ? goal : g)));
    GoalServices.getSummary().then(setSummary).catch(() => undefined);
  };

  const onProgress = async (goal: GoalDto, progress: number) => {
    try {
      const res = await GoalServices.setProgress(goal.id, progress);
      replace(res.goal);
      if (res.goal.status === "Completed") toast.success(res.message);
    } catch (err) {
      toast.error(getErrorMessage(err, "تعذر تحديث التقدم"));
    }
  };

  const onStatus = async (goal: GoalDto, status: GoalStatus) => {
    try {
      const res = await GoalServices.setStatus(goal.id, status);
      replace(res.goal);
      toast.success(res.message);
    } catch (err) {
      toast.error(getErrorMessage(err, "تعذر تحديث الحالة"));
    }
  };

  const onDelete = async (goal: GoalDto) => {
    if (!window.confirm(`حذف الهدف "${goal.title}"؟`)) return;
    try {
      const res = await GoalServices.remove(goal.id);
      toast.success(res.message);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, "تعذر حذف الهدف"));
    }
  };

  const byDuration = summary?.activeByDuration ?? {};

  return (
    <div className="page w-page p-page">
      <header className="page-header">
        <div>
          <h1>🎯 أهدافي</h1>
          <p className="muted">حدد هدفك، وتابع تقدمك قدام الوقت</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setForm({ goal: null })}>
          + هدف جديد
        </button>
      </header>

      {/* الملخص */}
      {summary && summary.total > 0 && (
        <div className="p-stats">
          <div className="p-stat">
            <span>🚀</span>
            <strong>{n(summary.active)}</strong>
            <small>شغالة</small>
          </div>
          <div className="p-stat">
            <span>✅</span>
            <strong>{n(summary.completed)}</strong>
            <small>اتحققت</small>
          </div>
          <div className={`p-stat ${summary.overdue ? "warn" : ""}`}>
            <span>⏰</span>
            <strong>{n(summary.overdue)}</strong>
            <small>متأخرة</small>
          </div>
          <div className="p-stat">
            <span>📈</span>
            <strong>{n(summary.averageProgress)}%</strong>
            <small>متوسط التقدم</small>
          </div>
        </div>
      )}

      {/* المدة */}
      <div className="p-segmented p-tabs">
        <button type="button" className={!duration ? "selected" : ""} onClick={() => setParam("duration")}>
          الكل
        </button>
        {GOAL_DURATIONS.map((d) => (
          <button
            key={d.value}
            type="button"
            className={duration === d.value ? "selected" : ""}
            onClick={() => setParam("duration", d.value)}
          >
            {d.short}
            {!!byDuration[d.value] && <span className="p-count">{n(byDuration[d.value]!)}</span>}
          </button>
        ))}
      </div>

      {/* الفلاتر */}
      <div className="p-filters">
        <div className="filter-chips">
          <button type="button" className={`chip ${!type ? "selected" : ""}`} onClick={() => setParam("type")}>
            كل المجالات
          </button>
          {GOAL_TYPES.map((t) => (
            <button
              key={t.value}
              type="button"
              className={`chip ${type === t.value ? "selected" : ""}`}
              onClick={() => setParam("type", t.value)}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>
        <select value={view} onChange={(e) => setParam("view", e.target.value === "active" ? undefined : e.target.value)}>
          <option value="active">الشغالة</option>
          <option value="done">المنتهية</option>
          <option value="all">الكل</option>
        </select>
      </div>

      {loading ? (
        <p className="muted">جاري التحميل...</p>
      ) : shown.length === 0 ? (
        <div className="card p-empty">
          <span aria-hidden>🎯</span>
          <p>{goals.length === 0 ? "لسه ماحطتش أهداف هنا." : "مفيش أهداف بالفلتر ده."}</p>
          <button type="button" className="btn btn-primary" onClick={() => setForm({ goal: null })}>
            حط أول هدف
          </button>
        </div>
      ) : (
        <div className="g-grid">
          {shown.map((g) => (
            <GoalCard
              key={g.id}
              goal={g}
              today={today}
              onProgress={onProgress}
              onStatus={onStatus}
              onEdit={(goal) => setForm({ goal })}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}

      {form && (
        <GoalFormModal
          goal={form.goal}
          defaultDuration={duration ?? "Monthly"}
          onClose={() => setForm(null)}
          onSaved={() => {
            setForm(null);
            load();
          }}
        />
      )}
    </div>
  );
};

export default GoalsPage;
