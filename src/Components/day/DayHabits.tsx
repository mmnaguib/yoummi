import React, { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { Minus, RotateCcw } from "lucide-react";
import { useSettings } from "../../Context/SettingsContext";
import { DailyHabitDto, DailySummaryDto } from "../../interfaces/Habit";
import HabitServices from "../../Services/HabitServices";
import { getErrorMessage } from "../../Utils/apiError";
import { formatDateOnly } from "../../Utils/DateFormat";
import { categoryIcon } from "../../Utils/Habits";
import Ring from "./Ring";

interface Props {
  date: Date;
  summary: DailySummaryDto | null;
  onChanged: () => void;
}

/**
 * عاداتي اليوم: دايرة لكل عادة مجدولة النهارده.
 * الضغط على الدايرة: "تمت/لا" بيقلب الحالة، و"بالعدد" بيزوّد واحد (و − بينقّص).
 */
const DayHabits = ({ date, summary, onChanged }: Props) => {
  const { format } = useSettings();
  const n = format.number;
  const [busy, setBusy] = useState<number | null>(null);
  const day = formatDateOnly(date);

  const save = async (h: DailyHabitDto, action: () => Promise<unknown>) => {
    setBusy(h.habit.id);
    try {
      await action();
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err, "تعذر حفظ العادة"));
    } finally {
      setBusy(null);
    }
  };

  const tap = (h: DailyHabitDto) => {
    if (h.habit.trackingType === "Count") {
      const value = (h.log?.value ?? 0) + 1;
      return save(h, () => HabitServices.saveLog(h.habit.id, day, { value }));
    }
    return save(h, () =>
      h.isCompleted ? HabitServices.deleteLog(h.habit.id, day) : HabitServices.saveLog(h.habit.id, day, { status: "Done" }),
    );
  };

  const decrement = (h: DailyHabitDto) => {
    const value = Math.max(0, (h.log?.value ?? 0) - 1);
    return save(h, () =>
      value === 0 ? HabitServices.deleteLog(h.habit.id, day) : HabitServices.saveLog(h.habit.id, day, { value }),
    );
  };

  const habits = summary?.habits ?? [];

  return (
    <section className="card d-card d-habits">
      <header className="d-card-head">
        <h2>
          <RotateCcw size={19} className="d-head-icon" /> عاداتي اليوم
          {summary && summary.total > 0 && (
            <span className="d-pill">
              {n(summary.completed)}/{n(summary.total)}
            </span>
          )}
        </h2>
        <Link to="/habits" className="d-link">
          الكل
        </Link>
      </header>

      {!summary ? (
        <p className="muted d-empty">جاري التحميل...</p>
      ) : habits.length === 0 ? (
        <div className="d-empty">
          <span className="d-empty-art" aria-hidden>
            🌱
          </span>
          <p>مفيش عادات مجدولة النهارده.</p>
          <Link to="/habits/new" className="btn btn-secondary btn-sm">
            + عادة جديدة
          </Link>
        </div>
      ) : (
        <div className="d-habit-grid">
          {habits.map((h) => {
            const isCount = h.habit.trackingType === "Count";
            const value = h.log?.value ?? 0;
            const target = h.habit.targetValue ?? 1;
            const progress = isCount ? Math.min(100, Math.round((value / Math.max(1, target)) * 100)) : h.isCompleted ? 100 : 0;
            return (
              <div key={h.habit.id} className={`d-habit ${h.isCompleted ? "done" : ""}`}>
                <button
                  type="button"
                  className="d-habit-ring"
                  onClick={() => tap(h)}
                  disabled={busy === h.habit.id}
                  title={isCount ? "اضغط تزوّد واحد" : h.isCompleted ? "اضغط تلغي" : "اضغط لو خلصتها"}
                >
                  <Ring value={progress} size={76} stroke={6}>
                    <span className="d-habit-icon">{categoryIcon(h.habit.category)}</span>
                    <small>{isCount ? `${n(value)}/${n(target)}` : h.isCompleted ? "✓" : `${n(0)}/${n(1)}`}</small>
                  </Ring>
                </button>
                {isCount && value > 0 && (
                  <button type="button" className="d-habit-minus" onClick={() => decrement(h)} aria-label="نقّص واحد">
                    <Minus size={12} />
                  </button>
                )}
                <span className="d-habit-title" title={h.habit.title}>
                  {h.habit.title}
                </span>
                {h.currentStreak > 0 ? (
                  <span className="d-streak" title="أيام ورا بعض">
                    🔥 {n(h.currentStreak)}
                  </span>
                ) : (
                  <span className="d-streak muted">{isCount && h.habit.unit ? h.habit.unit : " "}</span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default DayHabits;
