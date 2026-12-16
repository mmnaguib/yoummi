import React, { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { useSettings } from "../../Context/SettingsContext";
import { PrayerDayDto, PrayerDayItemDto, PrayerLogStatus } from "../../interfaces/Prayer";
import { PrayerLogServices } from "../../Services/PrayerServices";
import { getErrorMessage } from "../../Utils/apiError";
import { getPrayerDay } from "../../Utils/prayerTimes";
import {
  PRAYER_STATUS_OPTIONS,
  prayerStatusLabel,
  prayerTypeLabel,
  SLOT_TO_TIME_KEY,
  slotIcon,
} from "../../Utils/worship";
import "../../assets/styles/worship.css";

interface Props {
  date: Date;
  /** الكارت المختصر (صفحة يومي): الفروض بس وأزرار أقل */
  compact?: boolean;
  /** بيتنده بعد التحميل وبعد كل تسجيل (عشان الصفحة تحدّث الملخص) */
  onLoaded?: (day: PrayerDayDto) => void;
}

/**
 * قائمة صلوات يوم + تسجيل كل صلاة.
 * بعد التسجيل بتظهر الحالة، وزرار "تعديل" بيفتح الاختيارات تاني لو المستخدم سجّل غلط.
 * أسماء الصلوات نفسها ثابتة ومش بتتعدل من هنا.
 */
const PrayerChecklist = ({ date, compact = false, onLoaded }: Props) => {
  const { settings, format } = useSettings();
  const [day, setDay] = useState<PrayerDayDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(null);
  // الجماعة لكل صلاة قبل التسجيل
  const [jamaah, setJamaah] = useState<Record<number, boolean>>({});
  // الصلاة اللي بنعدّل تسجيلها دلوقتي
  const [editingId, setEditingId] = useState<number | null>(null);

  const dateKey = date.toDateString();
  const isToday = dateKey === format.today().toDateString();

  const load = useCallback(async () => {
    try {
      const data = await PrayerLogServices.getDay(date);
      setDay(data);
      onLoaded?.(data);
    } catch (err) {
      toast.error(getErrorMessage(err, "تعذر تحميل الصلوات"));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateKey]);

  useEffect(() => {
    setLoading(true);
    load();
  }, [load]);

  // مواقيت النهارده (عشان نعرض الوقت جنب كل صلاة)
  const times = useMemo(() => (isToday ? getPrayerDay(settings) : null), [isToday, settings]);
  const timeOf = (item: PrayerDayItemDto) => {
    const key = SLOT_TO_TIME_KEY[item.prayer.slot];
    const t = key && times?.times.find((p) => p.key === key);
    return t ? format.time(t.time) : null;
  };

  const record = async (item: PrayerDayItemDto, status: PrayerLogStatus) => {
    if (savingId) return;
    setSavingId(item.prayer.id);
    const inJamaah = item.prayer.type === "Fard" && status !== "Missed" && !!jamaah[item.prayer.id];
    try {
      const res = item.log
        ? await PrayerLogServices.update(item.log.id, { status, inJamaah, notes: item.log.notes })
        : await PrayerLogServices.add({ prayerItemId: item.prayer.id, date: day!.date, status, inJamaah });
      toast.success(res.message);
      setEditingId(null);
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err, "تعذر تسجيل الصلاة"));
    } finally {
      setSavingId(null);
    }
  };

  if (loading && !day) return <p className="muted">جاري التحميل...</p>;
  if (!day) return null;

  const items = compact ? day.items.filter((i) => i.prayer.type === "Fard") : day.items;
  if (items.length === 0) return <p className="muted">مفيش صلوات متضافة لسه.</p>;

  const fard = items.filter((i) => i.prayer.type === "Fard");
  const others = items.filter((i) => i.prayer.type !== "Fard");

  // في المختصر: "في وقتها" و"متأخر" بس (إلا في التعديل)، والباقي في الصفحة الكاملة
  const quick = PRAYER_STATUS_OPTIONS.filter((s) => s.value === "OnTime" || s.value === "Late");

  const startEdit = (item: PrayerDayItemDto) => {
    setJamaah((j) => ({ ...j, [item.prayer.id]: !!item.log?.inJamaah }));
    setEditingId(item.prayer.id);
  };

  const renderRow = (item: PrayerDayItemDto) => {
    const { prayer, log } = item;
    const time = timeOf(item);
    const saving = savingId === prayer.id;
    const editing = editingId === prayer.id;
    const statuses = compact && !editing ? quick : PRAYER_STATUS_OPTIONS;

    return (
      <li
        key={prayer.id}
        className={`w-prayer-row ${log ? `logged st-${log.status}` : ""} ${prayer.type !== "Fard" ? "is-sunnah" : ""}`}
      >
        <span className="w-prayer-icon" aria-hidden>
          {slotIcon(prayer.slot)}
        </span>

        <div className="w-prayer-info">
          <strong>{prayer.name}</strong>
          <small>
            {prayerTypeLabel(prayer.type)}
            {prayer.rakaat > 0 && ` · ${format.number(prayer.rakaat)} ركعات`}
            {time && ` · ${time}`}
          </small>
          {!compact && prayer.description && <small className="w-prayer-desc">{prayer.description}</small>}
        </div>

        {log && !editing ? (
          <div className="w-prayer-status">
            <span className={`w-status-chip st-${log.status}`}>
              {log.status === "Missed" ? "✗" : "✓"} {prayerStatusLabel(log.status)}
            </span>
            {log.inJamaah && <span className="w-status-chip jamaah">👥 جماعة</span>}
            <button type="button" className="w-edit-btn" onClick={() => startEdit(item)} title="تعديل التسجيل">
              ✎
            </button>
          </div>
        ) : (
          <div className="w-prayer-actions">
            {prayer.type === "Fard" && (
              <label className="w-jamaah-toggle" title="صليتها في جماعة">
                <input
                  type="checkbox"
                  checked={!!jamaah[prayer.id]}
                  onChange={(e) => setJamaah((j) => ({ ...j, [prayer.id]: e.target.checked }))}
                />
                <span>جماعة</span>
              </label>
            )}
            {statuses.map((s) => (
              <button
                key={s.value}
                type="button"
                className={`w-status-btn st-${s.value} ${log?.status === s.value ? "current" : ""}`}
                disabled={saving || savingId !== null}
                onClick={() => record(item, s.value)}
                title={s.label}
              >
                {s.short}
              </button>
            ))}
            {editing && (
              <button type="button" className="w-status-btn" onClick={() => setEditingId(null)}>
                إلغاء
              </button>
            )}
          </div>
        )}
      </li>
    );
  };

  return (
    <div className={`w-prayer-checklist ${compact ? "compact" : ""}`}>
      {compact ? (
        <ul className="w-prayer-list">{fard.map(renderRow)}</ul>
      ) : (
        <>
          <h3 className="w-section-title">
            الفروض <span>{format.number(day.fardDone)} / {format.number(day.fardTotal)}</span>
          </h3>
          <ul className="w-prayer-list">{fard.map(renderRow)}</ul>

          {others.length > 0 && (
            <>
              <h3 className="w-section-title">
                السنن والنوافل <span>{format.number(day.sunnahDone)} / {format.number(others.length)}</span>
              </h3>
              <ul className="w-prayer-list">{others.map(renderRow)}</ul>
            </>
          )}
          <p className="w-hint">لو سجّلت غلط اضغط ✎ جنب الصلاة وعدّل.</p>
        </>
      )}
    </div>
  );
};

export default PrayerChecklist;
