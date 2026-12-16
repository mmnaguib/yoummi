import React, { useEffect, useRef, useState } from "react";
import { MoreVertical } from "lucide-react";
import { useSettings } from "../../Context/SettingsContext";
import { GoalDto, GoalStatus } from "../../interfaces/Goal";
import { goalDurationShort, goalStatus, goalType, isGoalActive, timeElapsedPct } from "../../Utils/planner";

interface Props {
  goal: GoalDto;
  today: Date;
  onProgress: (goal: GoalDto, progress: number) => void;
  onStatus: (goal: GoalDto, status: GoalStatus) => void;
  onEdit: (goal: GoalDto) => void;
  onDelete: (goal: GoalDto) => void;
}

/** كارت هدف: التقدم بسلايدر + مقارنة بالوقت اللي عدّى */
const GoalCard = ({ goal, today, onProgress, onStatus, onEdit, onDelete }: Props) => {
  const { format } = useSettings();
  const n = format.number;
  const t = goalType(goal.type);
  const st = goalStatus(goal.status);
  const active = isGoalActive(goal.status);

  // السلايدر بيتحرك محلياً وبيتحفظ لما تسيبه
  const [draft, setDraft] = useState(goal.progress);
  useEffect(() => setDraft(goal.progress), [goal.progress]);
  const commit = () => draft !== goal.progress && onProgress(goal, draft);

  const [menu, setMenu] = useState(false);
  /** يقفل القايمة وينفّذ */
  const act = (fn: () => void) => () => {
    setMenu(false);
    fn();
  };
  const menuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!menu) return;
    const close = (e: MouseEvent) => !menuRef.current?.contains(e.target as Node) && setMenu(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [menu]);

  const elapsed = timeElapsedPct(goal.startDate, goal.endDate, today);
  // متأخر عن الخطة لو الوقت اللي عدّى أكتر من التقدم بفرق واضح
  const behind = active && elapsed - draft >= 20;

  const deadline = !active
    ? goal.status === "Completed"
      ? `اتحقق ${goal.completedAt ? format.date(goal.completedAt) : ""}`
      : st.label
    : goal.isOverdue
      ? `متأخر ${n(Math.abs(goal.daysLeft))} يوم`
      : goal.daysLeft === 0
        ? "آخر يوم النهارده"
        : `فاضل ${n(goal.daysLeft)} يوم`;

  return (
    <article
      className={`g-card st-${goal.status} ${goal.isOverdue ? "overdue" : ""}`}
      style={{ "--goal": t.color } as React.CSSProperties}
    >
      <header className="g-card-head">
        <span className="g-type">
          <span aria-hidden>{t.icon}</span> {t.label}
        </span>
        <span className="g-duration">{goalDurationShort(goal.duration)}</span>

        <div className="g-menu" ref={menuRef}>
          <button type="button" className="g-menu-btn" onClick={() => setMenu((m) => !m)} aria-label="خيارات">
            <MoreVertical size={16} />
          </button>
          {menu && (
            <div className="g-menu-list" role="menu">
              <button type="button" onClick={act(() => onEdit(goal))}>
                ✏️ تعديل
              </button>
              {goal.status !== "Completed" && (
                <button type="button" onClick={act(() => onStatus(goal, "Completed"))}>
                  ✅ اتحقق
                </button>
              )}
              {active ? (
                <>
                  <button type="button" onClick={act(() => onStatus(goal, "Failed"))}>
                    ❌ ماتحققش
                  </button>
                  <button type="button" onClick={act(() => onStatus(goal, "Cancelled"))}>
                    ⛔ إلغاء الهدف
                  </button>
                </>
              ) : (
                <button type="button" onClick={act(() => onStatus(goal, "InProgress"))}>
                  🔄 رجّعه شغال
                </button>
              )}
              <button type="button" className="danger" onClick={act(() => onDelete(goal))}>
                🗑️ حذف
              </button>
            </div>
          )}
        </div>
      </header>

      <h3 className="g-title">{goal.title}</h3>
      {goal.description && <p className="g-desc">{goal.description}</p>}

      <div className="g-progress">
        <div className="g-progress-top">
          <strong>{n(draft)}%</strong>
          {active && (
            <small className={behind ? "behind" : ""} title="نسبة المدة اللي عدّت">
              {behind ? "⚠️ " : "⏱️ "}الوقت {n(elapsed)}%
            </small>
          )}
        </div>
        <div className="g-bar">
          <span className="g-bar-fill" style={{ width: `${draft}%` }} />
          {active && <span className="g-bar-time" style={{ insetInlineStart: `${elapsed}%` }} />}
        </div>
        {active && (
          <div className="g-controls">
            <button type="button" onClick={() => onProgress(goal, Math.max(0, goal.progress - 10))} disabled={goal.progress <= 0}>
              −10
            </button>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={draft}
              onChange={(e) => setDraft(Number(e.target.value))}
              onPointerUp={commit}
              onKeyUp={commit}
              aria-label="نسبة التقدم"
            />
            <button type="button" onClick={() => onProgress(goal, Math.min(100, goal.progress + 10))}>
              +10
            </button>
          </div>
        )}
      </div>

      <footer className="g-card-foot">
        <span className="g-dates">
          {format.date(goal.startDate)} ← {format.date(goal.endDate)}
        </span>
        <span className={`g-deadline st-${goal.status} ${goal.isOverdue ? "overdue" : ""}`}>
          {active ? "" : `${st.icon} `}
          {deadline}
        </span>
      </footer>
    </article>
  );
};

export default GoalCard;
