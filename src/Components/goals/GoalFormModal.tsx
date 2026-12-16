import React, { useState } from "react";
import { toast } from "react-toastify";
import Modal from "../common/Modal";
import { useSettings } from "../../Context/SettingsContext";
import { GoalDto, GoalDuration, GoalInputDto, GoalStatus, GoalType } from "../../interfaces/Goal";
import { GoalServices } from "../../Services/GoalServices";
import { getErrorMessage } from "../../Utils/apiError";
import { formatDateOnly } from "../../Utils/DateFormat";
import { defaultGoalEnd, GOAL_DURATIONS, GOAL_STATUSES, GOAL_TYPES } from "../../Utils/planner";

interface Props {
  goal?: GoalDto | null;
  defaultDuration?: GoalDuration;
  onClose: () => void;
  onSaved: () => void;
}

/** إضافة / تعديل هدف */
const GoalFormModal = ({ goal, defaultDuration = "Monthly", onClose, onSaved }: Props) => {
  const { format } = useSettings();
  const editing = !!goal;

  const [title, setTitle] = useState(goal?.title ?? "");
  const [description, setDescription] = useState(goal?.description ?? "");
  const [type, setType] = useState<GoalType>(goal?.type ?? "Personal");
  const [duration, setDuration] = useState<GoalDuration>(goal?.duration ?? defaultDuration);
  const [startDate, setStartDate] = useState(goal?.startDate ?? formatDateOnly(format.today()));
  // تاريخ نهاية مخصص؟ (لو لأ بيتحسب من المدة)
  const [customEnd, setCustomEnd] = useState(!!goal && goal.endDate !== defaultGoalEnd(goal.startDate, goal.duration));
  const [endDate, setEndDate] = useState(goal?.endDate ?? "");
  const [status, setStatus] = useState<GoalStatus>(goal?.status ?? "Pending");
  const [saving, setSaving] = useState(false);

  const autoEnd = startDate ? defaultGoalEnd(startDate, duration) : "";
  const effectiveEnd = customEnd && endDate ? endDate : autoEnd;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || saving) return;
    if (effectiveEnd && startDate && effectiveEnd < startDate) {
      toast.error("تاريخ النهاية لازم يكون بعد البداية");
      return;
    }

    const dto: GoalInputDto = {
      title: title.trim(),
      description: description.trim() || null,
      type,
      duration,
      startDate: startDate || null,
      endDate: customEnd && endDate ? endDate : null,
      status: editing && status !== goal!.status ? status : null,
    };

    setSaving(true);
    try {
      const res = editing ? await GoalServices.update(goal!.id, dto) : await GoalServices.add(dto);
      toast.success(res.message);
      onSaved();
    } catch (err) {
      toast.error(getErrorMessage(err, "تعذر حفظ الهدف"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title={editing ? "تعديل الهدف" : "هدف جديد"} icon="🎯" onClose={onClose} wide>
      <form className="p-form" onSubmit={submit}>
        <label className="p-field">
          <span>الهدف</span>
          <input
            autoFocus
            value={title}
            maxLength={150}
            required
            placeholder="مثلاً: أخلص كورس React"
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>

        <label className="p-field">
          <span>
            تفاصيل <small>(اختياري)</small>
          </span>
          <textarea
            rows={3}
            value={description}
            maxLength={1000}
            placeholder="ليه الهدف ده مهم؟ هتعمله إزاي؟"
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>

        <div className="p-field">
          <span>المجال</span>
          <div className="p-type-grid">
            {GOAL_TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                className={`p-type-chip ${type === t.value ? "selected" : ""}`}
                style={{ "--chip": t.color } as React.CSSProperties}
                onClick={() => setType(t.value)}
              >
                <span aria-hidden>{t.icon}</span> {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-field">
          <span>المدة</span>
          <div className="p-segmented">
            {GOAL_DURATIONS.map((d) => (
              <button
                key={d.value}
                type="button"
                className={duration === d.value ? "selected" : ""}
                onClick={() => setDuration(d.value)}
              >
                {d.short}
              </button>
            ))}
          </div>
        </div>

        <div className="p-row">
          <label className="p-field">
            <span>من</span>
            <input type="date" value={startDate} required onChange={(e) => setStartDate(e.target.value)} />
          </label>
          <label className="p-field">
            <span>لحد</span>
            {customEnd ? (
              <input type="date" value={endDate || autoEnd} min={startDate} onChange={(e) => setEndDate(e.target.value)} />
            ) : (
              <input type="text" value={autoEnd ? format.date(autoEnd) : "—"} readOnly className="p-readonly" />
            )}
          </label>
        </div>
        <label className="p-check">
          <input
            type="checkbox"
            checked={customEnd}
            onChange={(e) => {
              setCustomEnd(e.target.checked);
              if (e.target.checked && !endDate) setEndDate(autoEnd);
            }}
          />
          تاريخ نهاية مخصص
        </label>

        {editing && (
          <label className="p-field">
            <span>الحالة</span>
            <select value={status} onChange={(e) => setStatus(e.target.value as GoalStatus)}>
              {GOAL_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.icon} {s.label}
                </option>
              ))}
            </select>
          </label>
        )}

        <div className="p-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            إلغاء
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving || !title.trim()}>
            {saving ? "جاري الحفظ..." : editing ? "حفظ التعديل" : "إضافة الهدف"}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default GoalFormModal;
