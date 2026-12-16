import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import {
  ArrowDown,
  ArrowUp,
  CalendarClock,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import { useSettings } from "../../Context/SettingsContext";
import { DailySummaryDto } from "../../interfaces/Habit";
import { PRIORITY_OPTIONS, TaskDaySummaryDto, TaskPriority, TaskResponseDto } from "../../interfaces/Task";
import HabitServices from "../../Services/HabitServices";
import TaskServices from "../../Services/TaskServices";
import { getErrorMessage } from "../../Utils/apiError";
import { formatDateOnly } from "../../Utils/DateFormat";
import { fromTimeInput, toTimeInput } from "../../Utils/Habits";
import "../../assets/styles/tasks.css";

const addDays = (d: Date, days: number) => {
  const copy = new Date(d);
  copy.setDate(copy.getDate() + days);
  return copy;
};

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

const priorityLabel = (p: TaskPriority) => PRIORITY_OPTIONS.find((o) => o.value === p)?.label ?? p;

/**
 * المهام: الحاجات اللي هتعملها النهارده مرة واحدة (اجتماع، مشوار، تقرير...).
 * مختلفة عن العادات (الصلاة، الأذكار، الورد) اللي بتتكرر وليها صفحة "يومي".
 */
const TasksPage = () => {
  const { format } = useSettings();
  const todayKey = format.today().toDateString();
  const today = useMemo(() => new Date(todayKey), [todayKey]);

  const [day, setDay] = useState<Date>(today);
  const [summary, setSummary] = useState<TaskDaySummaryDto | null>(null);
  const [habits, setHabits] = useState<DailySummaryDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<number | null>(null);

  const isToday = sameDay(day, today);

  const load = useCallback(async () => {
    try {
      const [tasks, habitDay] = await Promise.all([
        TaskServices.getDay(day),
        HabitServices.getDailyHabits(day).catch(() => null),
      ]);
      setSummary(tasks);
      setHabits(habitDay);
    } catch (err) {
      toast.error(getErrorMessage(err, "تعذر تحميل المهام"));
    } finally {
      setLoading(false);
    }
  }, [day]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  const tasks = summary?.tasks ?? [];
  const pending = tasks.filter((t) => !t.isDone);
  const done = tasks.filter((t) => t.isDone);
  const pct = summary && summary.total > 0 ? Math.round((summary.done / summary.total) * 100) : 0;

  // ============ العمليات ============

  const run = async (id: number | null, action: () => Promise<unknown>, error: string) => {
    setBusyId(id);
    try {
      await action();
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err, error));
    } finally {
      setBusyId(null);
    }
  };

  const toggle = (task: TaskResponseDto) =>
    run(task.id, () => TaskServices.toggle(task.id, !task.isDone), "تعذر تحديث المهمة");

  const remove = (task: TaskResponseDto) => {
    if (!window.confirm(`حذف "${task.title}"؟`)) return;
    run(task.id, () => TaskServices.remove(task.id), "تعذر حذف المهمة");
  };

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= pending.length) return;
    const ids = pending.map((t) => t.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    // نغيّر الترتيب على الشاشة فوراً
    setSummary((s) =>
      s ? { ...s, tasks: [...ids.map((id) => pending.find((t) => t.id === id)!), ...done] } : s,
    );
    run(null, () => TaskServices.reorder(ids), "تعذر ترتيب المهام");
  };

  const moveOverdue = () =>
    run(
      null,
      async () => {
        const res = await TaskServices.moveUnfinished(day);
        toast.success(res.message);
      },
      "تعذر نقل المهام",
    );

  const isRelative = Math.abs((day.getTime() - today.getTime()) / 86_400_000) <= 1.1;
  const dayTitle = isToday
    ? "النهارده"
    : sameDay(day, addDays(today, -1))
      ? "امبارح"
      : sameDay(day, addDays(today, 1))
        ? "بكرة"
        : format.date(day, { weekday: true, gregorianOnly: true });

  return (
    <div className="page tasks-page">
      <header className="tasks-header">
        <div>
          <h1>مهامي</h1>
          <p className="muted">اكتب الحاجات اللي وراك {isToday ? "النهارده" : "في اليوم ده"} وعلّم عليها لما تخلصها</p>
        </div>

        <div className="day-nav">
          <button type="button" className="icon-btn" onClick={() => setDay((d) => addDays(d, -1))} aria-label="اليوم اللي قبله">
            <ChevronRight size={18} />
          </button>
          <div className="day-nav-label">
            <strong>{dayTitle}</strong>
            <small>{format.date(day, { weekday: isRelative })}</small>
          </div>
          <button type="button" className="icon-btn" onClick={() => setDay((d) => addDays(d, 1))} aria-label="اليوم اللي بعده">
            <ChevronLeft size={18} />
          </button>
          {!isToday && (
            <button type="button" className="pill-btn" onClick={() => setDay(today)}>
              النهارده
            </button>
          )}
        </div>
      </header>

      <div className="tasks-layout">
        <div className="tasks-main">
          {/* التقدم */}
          <section className="tasks-card progress-card">
            <div className="progress-top">
              <span>
                {loading ? "…" : `${format.number(summary?.done ?? 0)} من ${format.number(summary?.total ?? 0)} مهام خلصت`}
              </span>
              <strong>{format.number(pct)}%</strong>
            </div>
            <div className="line-progress">
              <span style={{ width: `${pct}%` }} />
            </div>
          </section>

          {/* مهام متأخرة */}
          {!!summary?.overdueCount && day >= today && (
            <div className="overdue-banner">
              <CalendarClock size={18} />
              <span>
                عندك {format.number(summary.overdueCount)} مهام ماخلصتش من أيام فاتت
              </span>
              <button type="button" className="pill-btn" onClick={moveOverdue} disabled={busyId !== null}>
                انقلهم {isToday ? "للنهارده" : "لليوم ده"}
              </button>
            </div>
          )}

          {/* الإضافة */}
          <AddTaskForm date={day} onAdded={load} />

          {/* المهام */}
          <section className="tasks-card">
            {loading ? (
              <p className="tasks-empty">جاري التحميل...</p>
            ) : tasks.length === 0 ? (
              <div className="tasks-empty">
                <span aria-hidden>📝</span>
                <p>مفيش مهام {isToday ? "النهارده" : "في اليوم ده"}. اكتب أول حاجة وراك فوق.</p>
              </div>
            ) : (
              <>
                {pending.length > 0 && (
                  <ul className="task-list">
                    {pending.map((task, i) => (
                      <TaskRow
                        key={task.id}
                        task={task}
                        busy={busyId === task.id}
                        onToggle={() => toggle(task)}
                        onDelete={() => remove(task)}
                        onSaved={load}
                        onUp={i > 0 ? () => move(i, -1) : undefined}
                        onDown={i < pending.length - 1 ? () => move(i, 1) : undefined}
                      />
                    ))}
                  </ul>
                )}

                {pending.length === 0 && <p className="tasks-empty success">خلصت كل مهامك 🎉</p>}

                {done.length > 0 && (
                  <>
                    <div className="task-section-title">خلصت ({format.number(done.length)})</div>
                    <ul className="task-list done-list">
                      {done.map((task) => (
                        <TaskRow
                          key={task.id}
                          task={task}
                          busy={busyId === task.id}
                          onToggle={() => toggle(task)}
                          onDelete={() => remove(task)}
                          onSaved={load}
                        />
                      ))}
                    </ul>
                  </>
                )}
              </>
            )}
          </section>
        </div>

        {/* العادات: بنعرضها هنا ملخص بس، ومكانها الأساسي صفحة يومي */}
        <aside className="tasks-side">
          <section className="tasks-card habits-mini">
            <h3>
              <RotateCcw size={16} /> عاداتك {isToday ? "النهارده" : "في اليوم ده"}
            </h3>
            <p className="side-hint">
              الصلاة والأذكار والورد عادات بتتكرر، فبتتسجل في صفحة "يومي" مش هنا.
            </p>
            {habits && habits.total > 0 ? (
              <>
                <div className="progress-top">
                  <span>
                    {format.number(habits.completed)} من {format.number(habits.total)}
                  </span>
                  <strong>{format.number(Math.round((habits.completed / habits.total) * 100))}%</strong>
                </div>
                <div className="line-progress">
                  <span style={{ width: `${(habits.completed / habits.total) * 100}%` }} />
                </div>
              </>
            ) : (
              <p className="side-hint">مفيش عادات مجدولة.</p>
            )}
            <Link to="/day" className="pill-btn">
              سجّل عاداتك <ChevronLeft size={13} />
            </Link>
          </section>

          <section className="tasks-card tips">
            <h3>💡 نصيحة</h3>
            <p className="side-hint">
              تقدر تلصق كذا مهمة مرة واحدة، كل سطر هيتحسب مهمة لوحده. ابدأ يومك بأهم 3 حاجات وخليهم "مهمة جداً".
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
};

// ============ فورم الإضافة ============

const AddTaskForm = ({ date, onAdded }: { date: Date; onAdded: () => void }) => {
  const [text, setText] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("Normal");
  const [time, setTime] = useState("");
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const lines = text
    .split("\n")
    .map((l) => l.replace(/^\s*([-*•]|\d+[.)-])\s*/, "").trim())
    .filter(Boolean);

  const submit = async () => {
    if (lines.length === 0 || saving) return;
    setSaving(true);
    try {
      // كل سطر مهمة، وبنضيفهم بالترتيب
      for (const title of lines) {
        await TaskServices.add({
          title: title.slice(0, 150),
          priority,
          date: formatDateOnly(date),
          dueTime: lines.length === 1 ? fromTimeInput(time) : null,
        });
      }
      if (lines.length > 1) toast.success(`تم إضافة ${lines.length} مهام`);
      setText("");
      setTime("");
      setPriority("Normal");
      onAdded();
      inputRef.current?.focus();
    } catch (err) {
      toast.error(getErrorMessage(err, "تعذر إضافة المهمة"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      className="tasks-card add-task"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div className="add-task-row">
        <Plus size={18} className="add-icon" />
        <textarea
          ref={inputRef}
          rows={Math.min(6, Math.max(1, text.split("\n").length))}
          placeholder="إيه اللي وراك؟ اكتب واضغط Enter (Shift+Enter لسطر جديد)"
          value={text}
          disabled={saving}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              submit();
            }
          }}
        />
      </div>

      <div className="add-task-options">
        <div className="priority-pick" role="radiogroup" aria-label="الأولوية">
          {PRIORITY_OPTIONS.map((p) => (
            <button
              key={p.value}
              type="button"
              role="radio"
              aria-checked={priority === p.value}
              className={`priority-chip p-${p.value} ${priority === p.value ? "selected" : ""}`}
              onClick={() => setPriority(p.value)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <label className="time-field" title={lines.length > 1 ? "الوقت بيتحط لما تضيف مهمة واحدة بس" : "وقت اختياري"}>
          <Clock size={14} />
          <input type="time" title="الساعة (هيوصلك تذكير قبلها)" aria-label="ساعة المهمة" value={time} disabled={lines.length > 1} onChange={(e) => setTime(e.target.value)} />
        </label>

        <button type="submit" className="add-btn" disabled={saving || lines.length === 0}>
          {saving ? "جاري الإضافة..." : lines.length > 1 ? `إضافة ${lines.length} مهام` : "إضافة"}
        </button>
      </div>
    </form>
  );
};

// ============ سطر مهمة ============

interface TaskRowProps {
  task: TaskResponseDto;
  busy: boolean;
  onToggle: () => void;
  onDelete: () => void;
  onSaved: () => void;
  onUp?: () => void;
  onDown?: () => void;
}

const TaskRow = ({ task, busy, onToggle, onDelete, onSaved, onUp, onDown }: TaskRowProps) => {
  const { format } = useSettings();
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(task.title);
  const [notes, setNotes] = useState(task.notes ?? "");
  const [priority, setPriority] = useState<TaskPriority>(task.priority);
  const [time, setTime] = useState(toTimeInput(task.dueTime));
  const [saving, setSaving] = useState(false);

  const startEdit = () => {
    setTitle(task.title);
    setNotes(task.notes ?? "");
    setPriority(task.priority);
    setTime(toTimeInput(task.dueTime));
    setEditing(true);
  };

  const save = async () => {
    if (!title.trim()) return toast.error("اكتب عنوان المهمة");
    setSaving(true);
    try {
      await TaskServices.update(task.id, {
        title: title.trim(),
        notes: notes.trim() || null,
        date: task.date,
        dueTime: fromTimeInput(time),
        priority,
        sortNumber: task.sortNumber,
      });
      setEditing(false);
      onSaved();
    } catch (err) {
      toast.error(getErrorMessage(err, "تعذر حفظ المهمة"));
    } finally {
      setSaving(false);
    }
  };

  if (editing) {
    return (
      <li className="task-row editing">
        <div className="task-edit">
          <input
            autoFocus
            value={title}
            maxLength={150}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") save();
              if (e.key === "Escape") setEditing(false);
            }}
          />
          <textarea rows={2} placeholder="ملاحظات (اختياري)" value={notes} maxLength={500} onChange={(e) => setNotes(e.target.value)} />
          <div className="add-task-options">
            <div className="priority-pick">
              {PRIORITY_OPTIONS.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  className={`priority-chip p-${p.value} ${priority === p.value ? "selected" : ""}`}
                  onClick={() => setPriority(p.value)}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <label className="time-field">
              <Clock size={14} />
              <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </label>
            <div className="edit-actions">
              <button type="button" className="icon-btn" onClick={() => setEditing(false)} aria-label="إلغاء">
                <X size={16} />
              </button>
              <button type="button" className="add-btn" disabled={saving} onClick={save}>
                {saving ? "..." : "حفظ"}
              </button>
            </div>
          </div>
        </div>
      </li>
    );
  }

  return (
    <li className={`task-row ${task.isDone ? "done" : ""} prio-${task.priority}`}>
      <button
        type="button"
        className={`task-check ${task.isDone ? "checked" : ""}`}
        onClick={onToggle}
        disabled={busy}
        aria-label={task.isDone ? "رجّعها مش مكتملة" : "علّم إنها خلصت"}
      >
        {task.isDone && <Check size={13} strokeWidth={3} />}
      </button>

      <div className="task-body" onDoubleClick={startEdit}>
        <span className="task-title">{task.title}</span>
        <div className="task-meta">
          {task.priority !== "Normal" && <span className={`prio-tag p-${task.priority}`}>{priorityLabel(task.priority)}</span>}
          {task.dueTime && (
            <span className="time-tag">
              <Clock size={12} /> {format.time(task.dueTime)}
            </span>
          )}
          {task.notes && <span className="task-notes">{task.notes}</span>}
        </div>
      </div>

      <div className="task-actions">
        {onUp && (
          <button type="button" className="mini-btn" onClick={onUp} aria-label="لفوق">
            <ArrowUp size={14} />
          </button>
        )}
        {onDown && (
          <button type="button" className="mini-btn" onClick={onDown} aria-label="لتحت">
            <ArrowDown size={14} />
          </button>
        )}
        <button type="button" className="mini-btn" onClick={startEdit} aria-label="تعديل">
          <Pencil size={14} />
        </button>
        <button type="button" className="mini-btn danger" onClick={onDelete} disabled={busy} aria-label="حذف">
          <Trash2 size={14} />
        </button>
      </div>
    </li>
  );
};

export default TasksPage;
