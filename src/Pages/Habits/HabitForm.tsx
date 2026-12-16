import React, { useState } from "react";
import { HabitDto, WeekDay } from "../../interfaces/Habit";
import { useSettings } from "../../Context/SettingsContext";
import { getErrorMessage } from "../../Utils/apiError";
import { orderWeek } from "../../Utils/formatters";
import {
  ALL_DAYS,
  CATEGORY_OPTIONS,
  emptyHabitForm,
  formValuesToDto,
  HabitFormValues,
  TRACKING_OPTIONS,
  UNIT_SUGGESTIONS,
  validateHabitForm,
  WEEK_DAYS,
} from "../../Utils/Habits";

interface HabitFormProps {
  initialValues?: HabitFormValues;
  submitLabel: string;
  /** في التعديل بس: إظهار خيار إيقاف العادة */
  showActiveToggle?: boolean;
  /** في التعديل: مينفعش تغير النوع لو العادة ليها سجلات (السيرفر هيرفض) */
  onSubmit: (dto: HabitDto) => Promise<void>;
  onCancel?: () => void;
}

/** فورم واحد مشترك بين إضافة العادة وتعديلها */
const HabitForm = ({
  initialValues = emptyHabitForm,
  submitLabel,
  showActiveToggle = false,
  onSubmit,
  onCancel,
}: HabitFormProps) => {
  const [values, setValues] = useState<HabitFormValues>(initialValues);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // دالة واحدة لتحديث أي حقل
  const set = <K extends keyof HabitFormValues>(key: K, value: HabitFormValues[K]) =>
    setValues((prev) => ({ ...prev, [key]: value }));

  const toggleDay = (day: WeekDay) =>
    set(
      "days",
      values.days.includes(day) ? values.days.filter((d) => d !== day) : [...values.days, day],
    );

  const { weekStart } = useSettings().settings;
  const allDaysSelected = values.days.length === ALL_DAYS.length;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    const validationError = validateHabitForm(values);
    if (validationError) {
      setError(validationError);
      return;
    }

    setSaving(true);
    try {
      await onSubmit(formValuesToDto(values));
    } catch (err) {
      setError(getErrorMessage(err, "تعذر حفظ العادة"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="habit-form" onSubmit={handleSubmit}>
      {/* الاسم */}
      <label className="field">
        <span className="field-label">اسم العادة</span>
        <input
          type="text"
          required
          maxLength={100}
          placeholder="مثلاً: صلاة الفجر في المسجد"
          value={values.title}
          onChange={(e) => set("title", e.target.value)}
        />
      </label>

      {/* التصنيف */}
      <label className="field">
        <span className="field-label">التصنيف</span>
        <select
          value={values.category}
          onChange={(e) => set("category", e.target.value as HabitFormValues["category"])}
        >
          {CATEGORY_OPTIONS.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </label>

      {/* طريقة المتابعة */}
      <fieldset className="field">
        <legend className="field-label">طريقة المتابعة</legend>
        <div className="choice-cards">
          {TRACKING_OPTIONS.map((option) => (
            <label
              key={option.value}
              className={`choice-card ${values.trackingType === option.value ? "selected" : ""}`}
            >
              <input
                type="radio"
                name="trackingType"
                value={option.value}
                checked={values.trackingType === option.value}
                onChange={() => set("trackingType", option.value)}
              />
              <span className="choice-title">{option.label}</span>
              <span className="choice-hint">{option.hint}</span>
            </label>
          ))}
        </div>
      </fieldset>

      {/* الهدف والوحدة: يظهروا بس لو بالعدد */}
      {values.trackingType === "Count" && (
        <div className="field-row">
          <label className="field">
            <span className="field-label">الهدف اليومي</span>
            <input
              type="number"
              min={0.01}
              step="any"
              inputMode="decimal"
              placeholder="5"
              value={values.targetValue}
              onChange={(e) => set("targetValue", e.target.value)}
            />
          </label>

          <label className="field">
            <span className="field-label">الوحدة</span>
            <input
              type="text"
              maxLength={30}
              list="unit-suggestions"
              placeholder="صفحة"
              value={values.unit}
              onChange={(e) => set("unit", e.target.value)}
            />
            <datalist id="unit-suggestions">
              {UNIT_SUGGESTIONS.map((u) => (
                <option key={u} value={u} />
              ))}
            </datalist>
          </label>
        </div>
      )}

      {/* الأيام */}
      <fieldset className="field">
        <legend className="field-label">الأيام</legend>
        <div className="day-chips">
          <button
            type="button"
            className={`chip ${allDaysSelected ? "selected" : ""}`}
            onClick={() => set("days", allDaysSelected ? [] : [...ALL_DAYS])}
          >
            كل يوم
          </button>
          {orderWeek(WEEK_DAYS, weekStart).map((day) => (
            <button
              key={day.value}
              type="button"
              aria-pressed={values.days.includes(day.value)}
              className={`chip ${values.days.includes(day.value) ? "selected" : ""}`}
              onClick={() => toggleDay(day.value)}
            >
              {day.short}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="field-row">
        {/* وقت التذكير */}
        <label className="field">
          <span className="field-label">
            وقت التذكير <span className="optional">(اختياري)</span>
          </span>
          <input
            type="time"
            value={values.reminderTime}
            onChange={(e) => set("reminderTime", e.target.value)}
          />
          <span className="field-hint">🔔 هيوصلك إشعار في الميعاد ده لو الإشعارات متفعلة</span>
        </label>

        {/* المجموعة */}
        <label className="field">
          <span className="field-label">
            المجموعة <span className="optional">(اختياري)</span>
          </span>
          <input
            type="text"
            maxLength={50}
            placeholder="مثلاً: الصباح"
            value={values.groupKey}
            onChange={(e) => set("groupKey", e.target.value)}
          />
        </label>
      </div>

      {showActiveToggle && (
        <label className="checkbox-field">
          <input
            type="checkbox"
            checked={values.isActive}
            onChange={(e) => set("isActive", e.target.checked)}
          />
          العادة نشطة (لو قفلتها مش هتظهر في شاشة اليوم)
        </label>
      )}

      {error && (
        <div role="alert" className="form-error">
          {error}
        </div>
      )}

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? "جاري الحفظ..." : submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={saving}>
            إلغاء
          </button>
        )}
      </div>
    </form>
  );
};

export default HabitForm;
