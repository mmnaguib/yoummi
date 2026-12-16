import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { Check, Clock, Pencil, Plus, SquareCheckBig, Trash2, X } from "lucide-react";
import { useSettings } from "../../Context/SettingsContext";
import { PRIORITY_OPTIONS, TaskDaySummaryDto, TaskPriority, TaskResponseDto } from "../../interfaces/Task";
import TaskServices from "../../Services/TaskServices";
import { getErrorMessage } from "../../Utils/apiError";
import { formatDateOnly } from "../../Utils/DateFormat";
import { fromTimeInput, minutesOf, toTimeInput } from "./useDayData";

interface Props {
  date: Date;
  summary: TaskDaySummaryDto | null;
  onChanged: () => void;
}

const PRIORITY_SHORT: Record<TaskPriority, string> = { High: "مهمة", Normal: "عادية", Low: "مش مستعجلة" };

/** الأول اللي ماخلصش (اللي ليه وقت بالترتيب)، وبعدين اللي خلص */
function sortTasks(list: TaskResponseDto[]) {
  const rank = (t: TaskResponseDto) => (t.dueTime ? minutesOf(t.dueTime) : 24 * 60 + t.sortNumber);
  return [...list].sort((a, b) => Number(a.isDone) - Number(b.isDone) || rank(a) - rank(b));
}

/** مهامي اليوم: إضافة سريعة، إكمال، تعديل، حذف */
const DayTasks = ({ date, summary, onChanged }: Props) => {
  const { format } = useSettings();
  const n = format.number;
  const [adding, setAdding] = useState(false);
  const [busy, setBusy] = useState<number | null>(null);

  const tasks = useMemo(() => sortTasks(summary?.tasks ?? []), [summary]);
  const overdue = summary?.overdueCount ?? 0;

  const run = async (id: number | null, fn: () => Promise<unknown>, fail: string) => {
    setBusy(id);
    try {
      await fn();
      onChanged();
    } catch (err) {
      toast.error(getErrorMessage(err, fail));
    } finally {
      setBusy(null);
    }
  };

  const toggle = (t: TaskResponseDto) => run(t.id, () => TaskServices.toggle(t.id, !t.isDone), "تعذر تحديث المهمة");
  const remove = (t: TaskResponseDto) => {
    if (!window.confirm(`حذف "${t.title}"؟`)) return;
    run(t.id, () => TaskServices.remove(t.id), "تعذر حذف المهمة");
  };
  const moveOverdue = () =>
    run(
      null,
      async () => {
        const res = await TaskServices.moveUnfinished(date);
        toast.success(res.message);
      },
      "تعذر نقل المهام",
    );

  return (
    <section className="card d-card d-tasks">
      <header className="d-card-head">
        <h2>
          <SquareCheckBig size={20} className="d-head-icon" /> مهامي اليوم
          {summary && summary.total > 0 && (
            <span className="d-pill">
              {n(summary.done)}/{n(summary.total)}
            </span>
          )}
        </h2>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => setAdding((a) => !a)}>
          {adding ? <X size={15} /> : <Plus size={15} />} {adding ? "إلغاء" : "إضافة مهمة"}
        </button>
      </header>

      {adding && <TaskForm date={date} onDone={() => {
            setAdding(false);
            onChanged();
          }} onCancel={() => setAdding(false)} />}

      {overdue > 0 && (
        <div className="d-alert">
          <span>
            عندك {n(overdue)} {overdue === 1 ? "مهمة" : "مهام"} ماخلصتش من أيام فاتت
          </span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={moveOverdue}>
            انقلها للنهارده
          </button>
        </div>
      )}

      {!summary ? (
        <p className="muted d-empty">جاري التحميل...</p>
      ) : tasks.length === 0 ? (
        <div className="d-empty">
          <span className="d-empty-art" aria-hidden>
            🗒️
          </span>
          <p>مفيش مهام النهارده. ضيف أول مهمة وابدأ يومك.</p>
        </div>
      ) : (
        <ol className="d-task-list">
          {tasks.map((t, i) => (
            <TaskItem
              key={t.id}
              task={t}
              index={i + 1}
              busy={busy === t.id}
              onToggle={() => toggle(t)}
              onDelete={() => remove(t)}
              onSaved={onChanged}
            />
          ))}
        </ol>
      )}

      <Link to="/tasks" className="d-more">
        كل المهام ←
      </Link>
    </section>
  );
};

// ================== مهمة واحدة ==================

const TaskItem = ({
  task,
  index,
  busy,
  onToggle,
  onDelete,
  onSaved,
}: {
  task: TaskResponseDto;
  index: number;
  busy: boolean;
  onToggle: () => void;
  onDelete: () => void;
  onSaved: () => void;
}) => {
  const { format } = useSettings();
  const [editing, setEditing] = useState(false);

  if (editing) {
    return (
      <li className="d-task editing">
        <TaskForm task={task} onDone={() => {
            setEditing(false);
            onSaved();
          }} onCancel={() => setEditing(false)} />
      </li>
    );
  }

  const time = task.dueTime ? format.time(task.dueTime) : null;

  return (
    <li className={`d-task ${task.isDone ? "done" : ""} p-${task.priority}`}>
      <button
        type="button"
        className="d-check"
        onClick={onToggle}
        disabled={busy}
        aria-pressed={task.isDone}
        aria-label={task.isDone ? "رجّعها مش متعملة" : "خلصت"}
      >
        {task.isDone && <Check size={14} strokeWidth={3} />}
      </button>
      <span className="d-task-num">{format.number(index)}</span>
      <div className="d-task-body">
        <span className="d-task-title">{task.title}</span>
        <span className="d-task-meta">
          {time && (
            <span className="d-time">
              <Clock size={12} /> {time}
            </span>
          )}
          <span className={`d-priority p-${task.priority}`}>{PRIORITY_SHORT[task.priority]}</span>
        </span>
      </div>
      <div className="d-task-actions">
        <button type="button" className="d-icon-btn" onClick={() => setEditing(true)} title="تعديل">
          <Pencil size={14} />
        </button>
        <button type="button" className="d-icon-btn danger" onClick={onDelete} title="حذف">
          <Trash2 size={14} />
        </button>
      </div>
    </li>
  );
};

// ================== فورم الإضافة / التعديل ==================

const TaskForm = ({
  task,
  date,
  onDone,
  onCancel,
}: {
  task?: TaskResponseDto;
  date?: Date;
  onDone: () => void;
  onCancel: () => void;
}) => {
  const [title, setTitle] = useState(task?.title ?? "");
  const [time, setTime] = useState(toTimeInput(task?.dueTime));
  const [priority, setPriority] = useState<TaskPriority>(task?.priority ?? "Normal");
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || saving) return;
    setSaving(true);
    try {
      if (task) {
        await TaskServices.update(task.id, {
          title: title.trim().slice(0, 150),
          notes: task.notes,
          date: task.date,
          dueTime: fromTimeInput(time),
          priority,
          sortNumber: task.sortNumber,
        });
      } else {
        await TaskServices.add({
          title: title.trim().slice(0, 150),
          date: formatDateOnly(date ?? new Date()),
          dueTime: fromTimeInput(time),
          priority,
        });
        toast.success("اتضافت المهمة");
      }
      onDone();
    } catch (err) {
      toast.error(getErrorMessage(err, "تعذر حفظ المهمة"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="d-task-form" onSubmit={submit}>
      <input
        autoFocus
        className="d-task-input"
        value={title}
        maxLength={150}
        placeholder="المهمة الجاية إيه؟"
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && onCancel()}
      />
      <div className="d-task-form-row">
        <label className="d-mini-field" title="الوقت (اختياري)">
          <Clock size={14} />
          <input type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        </label>
        <select value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)} aria-label="الأولوية">
          {PRIORITY_OPTIONS.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
        <div className="d-task-form-actions">
          <button type="button" className="btn btn-secondary btn-sm" onClick={onCancel}>
            إلغاء
          </button>
          <button type="submit" className="btn btn-primary btn-sm" disabled={saving || !title.trim()}>
            {saving ? "..." : task ? "حفظ" : "إضافة"}
          </button>
        </div>
      </div>
    </form>
  );
};

export default DayTasks;
