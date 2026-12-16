import React, { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { HabitCategory, HabitResponseDto } from "../../interfaces/Habit";
import { useFormatter } from "../../Context/SettingsContext";
import HabitServices from "../../Services/HabitServices";
import { getErrorMessage } from "../../Utils/apiError";
import {
  CATEGORY_OPTIONS,
  describeScheduleDays,
  describeTarget,
  groupByCategory,
  habitToDto,
} from "../../Utils/Habits";
import "../../assets/styles/habits.css";

const HabitsPage = () => {
  // التصنيف من الرابط: /habits?category=Health
  const [searchParams, setSearchParams] = useSearchParams();
  const category = (searchParams.get("category") as HabitCategory | null) ?? undefined;

  const format = useFormatter();
  const [habits, setHabits] = useState<HabitResponseDto[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);

  const loadHabits = useCallback(async () => {
    setLoading(true);
    try {
      setHabits(await HabitServices.getAll({ category, includeInactive: true }));
    } catch (err) {
      toast.error(getErrorMessage(err, "تعذر تحميل العادات"));
    } finally {
      setLoading(false);
    }
  }, [category]);

  useEffect(() => {
    loadHabits();
  }, [loadHabits]);

  const toggleActive = async (habit: HabitResponseDto) => {
    setBusyId(habit.id);
    try {
      const res = await HabitServices.updateHabit(habit.id, {
        ...habitToDto(habit),
        isActive: !habit.isActive,
      });
      setHabits((prev) => prev.map((h) => (h.id === habit.id ? res.habit : h)));
      toast.success(res.habit.isActive ? "تم تفعيل العادة" : "تم إيقاف العادة");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const deleteHabit = async (habit: HabitResponseDto) => {
    if (!window.confirm(`متأكد إنك عايز تحذف "${habit.title}"؟ كل سجلاتها هتتحذف معاها.`)) return;

    setBusyId(habit.id);
    try {
      await HabitServices.deleteHabit(habit.id);
      setHabits((prev) => prev.filter((h) => h.id !== habit.id));
      toast.success("تم حذف العادة");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="page">
      <header className="page-header">
        <h1>عاداتي</h1>
        <Link to="/habits/new" className="btn btn-primary">
          + إضافة عادة
        </Link>
      </header>

      {/* فلتر التصنيف */}
      <div className="filter-chips">
        <button
          type="button"
          className={`chip ${!category ? "selected" : ""}`}
          onClick={() => setSearchParams({})}
        >
          الكل
        </button>
        {CATEGORY_OPTIONS.map((c) => (
          <button
            key={c.value}
            type="button"
            className={`chip ${category === c.value ? "selected" : ""}`}
            onClick={() => setSearchParams({ category: c.value })}
          >
            {c.label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="muted">جاري التحميل...</p>
      ) : habits.length === 0 ? (
        <div className="card empty-state">
          <p>{category ? "مفيش عادات في التصنيف ده لسه." : "لسه ما ضفتش أي عادة."}</p>
          <Link to="/habits/new" className="btn btn-primary">
            أضف أول عادة
          </Link>
        </div>
      ) : (
        <div className="group-list">
          {groupByCategory(habits, (h) => h.category).map((group) => (
            <section key={group.value} className="card group-card">
              <header className="group-header">
                <h2>
                  <span aria-hidden>{group.icon}</span> {group.label}
                </h2>
                <span className="group-count">{group.items.length}</span>
              </header>

              <ul className="group-rows">
                {group.items.map((habit) => (
                  <li key={habit.id} className={`manage-row ${habit.isActive ? "" : "inactive"}`}>
                    <div className="habit-info">
                      <div className="habit-title-row">
                        <h3>{habit.title}</h3>
                        {!habit.isActive && <span className="badge badge-muted">متوقفة</span>}
                      </div>
                      <p className="habit-meta">
                        <span>🎯 {describeTarget(habit)}</span>
                        <span>📅 {describeScheduleDays(habit.scheduleDays)}</span>
                        {habit.reminderTime && <span>⏰ {format.time(habit.reminderTime)}</span>}
                        {habit.groupKey && <span>🏷️ {habit.groupKey}</span>}
                      </p>
                    </div>

                    <div className="habit-actions">
                      <Link to={`/habits/${habit.id}/edit`} className="btn btn-secondary btn-sm">
                        تعديل
                      </Link>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={busyId === habit.id}
                        onClick={() => toggleActive(habit)}
                      >
                        {habit.isActive ? "إيقاف" : "تفعيل"}
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        disabled={busyId === habit.id}
                        onClick={() => deleteHabit(habit)}
                      >
                        حذف
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};

export default HabitsPage;
