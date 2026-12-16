import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { DailyHabitDto } from "../../interfaces/Habit";
import HabitServices from "../../Services/HabitServices";
import { getErrorMessage } from "../../Utils/apiError";

interface DailyHabitRowProps {
  item: DailyHabitDto;
  /** "YYYY-MM-DD" */
  date: string;
  /** بعد أي تسجيل، عشان الصفحة تحدّث العداد والـ streak */
  onChanged: () => void;
}

/** سطر عادة واحدة جوه كارت التصنيف في شاشة اليوم */
const DailyHabitRow = (props: DailyHabitRowProps) =>
  props.item.habit.trackingType === "Count" ? <CountRow {...props} /> : <CheckRow {...props} />;

// ============ عادة تمت / لا: checkbox ============
const CheckRow = ({ item, date, onChanged }: DailyHabitRowProps) => {
  const { habit, isCompleted, currentStreak } = item;
  // بنغيّر الشكل فوراً (optimistic) وبعدين نحفظ
  const [checked, setChecked] = useState(isCompleted);
  const [saving, setSaving] = useState(false);

  useEffect(() => setChecked(isCompleted), [isCompleted]);

  const toggle = async () => {
    const next = !checked;
    setChecked(next);
    setSaving(true);
    try {
      if (next) {
        await HabitServices.saveLog(habit.id, date, { status: "Done" });
      } else {
        await HabitServices.deleteLog(habit.id, date);
      }
      onChanged();
    } catch (err) {
      setChecked(!next); // نرجّع الحالة لو الحفظ فشل
      toast.error(getErrorMessage(err, "تعذر حفظ التسجيل"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <li className={`daily-row ${checked ? "done" : ""}`}>
      <label className="daily-check">
        <input type="checkbox" checked={checked} disabled={saving} onChange={toggle} />
        <span className="daily-title">{habit.title}</span>
      </label>
      <Streak days={currentStreak} />
    </li>
  );
};

// ============ عادة بالعدد: خانة رقم + شريط تقدم ============
const CountRow = ({ item, date, onChanged }: DailyHabitRowProps) => {
  const { habit, log, isCompleted, currentStreak } = item;
  const savedValue = log?.value?.toString() ?? "";
  const [value, setValue] = useState(savedValue);
  const [saving, setSaving] = useState(false);

  useEffect(() => setValue(savedValue), [savedValue]);

  const target = habit.targetValue ?? 0;
  const current = Number(value) || 0;
  const progress = target > 0 ? Math.min(100, Math.round((current / target) * 100)) : 0;

  const persist = async (raw: string) => {
    if (raw === savedValue) return; // مفيش تغيير

    const number = Number(raw);
    if (raw !== "" && (Number.isNaN(number) || number < 0)) {
      toast.error("اكتب رقم صحيح");
      setValue(savedValue);
      return;
    }

    setSaving(true);
    try {
      if (raw === "") {
        await HabitServices.deleteLog(habit.id, date);
      } else {
        await HabitServices.saveLog(habit.id, date, { value: number });
      }
      onChanged();
    } catch (err) {
      setValue(savedValue);
      toast.error(getErrorMessage(err, "تعذر حفظ التسجيل"));
    } finally {
      setSaving(false);
    }
  };

  // زرار "خلصت" بيحط الهدف كامل ويحفظ على طول
  const completeAll = () => {
    setValue(String(target));
    persist(String(target));
  };

  return (
    <li className={`daily-row ${isCompleted ? "done" : ""}`}>
      <div className="daily-count">
        <div className="daily-count-top">
          <span className="daily-title">{habit.title}</span>
          <div className="daily-count-input">
            <input
              type="number"
              min={0}
              step="any"
              inputMode="decimal"
              aria-label={`عدد ${habit.unit ?? ""} في ${habit.title}`}
              value={value}
              disabled={saving}
              placeholder="0"
              onChange={(e) => setValue(e.target.value)}
              onBlur={() => persist(value)}
              onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
            />
            <span className="daily-target">
              / {target} {habit.unit}
            </span>
            {!isCompleted && (
              <button type="button" className="btn btn-secondary btn-sm" disabled={saving} onClick={completeAll}>
                خلصت
              </button>
            )}
          </div>
        </div>
        <div className="progress" aria-hidden>
          <div className="progress-bar" style={{ width: `${progress}%` }} />
        </div>
      </div>
      <Streak days={currentStreak} />
    </li>
  );
};

const Streak = ({ days }: { days: number }) =>
  days > 0 ? (
    <span className="streak" title="أيام متتالية">
      🔥 {days}
    </span>
  ) : null;

export default DailyHabitRow;
