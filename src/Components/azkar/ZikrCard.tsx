import React, { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import { useSettings } from "../../Context/SettingsContext";
import { AzkarDayItemDto } from "../../interfaces/Azkar";
import { DateOnly } from "../../interfaces/Habit";
import { AzkarLogServices } from "../../Services/AzkarServices";
import { getErrorMessage } from "../../Utils/apiError";

interface Props {
  item: AzkarDayItemDto;
  date: DateOnly;
  /** بعد كل حفظ: العدد الكلي للذكر ده في اليوم */
  onSaved?: (azkarItemId: number, total: number) => void;
}

/** بعد آخر ضغطة بكام ملّي ثانية نحفظ */
const SAVE_DELAY_MS = 1200;

/**
 * كارت ذكر واحد بعدّاد: كل ضغطة بتزوّد واحد لحد العدد المطلوب.
 * الضغطات بتتجمع وتتحفظ مرة واحدة (سطر جديد في AzkarLogs بالعدد)،
 * فمفيش طلب للسيرفر مع كل ضغطة.
 */
const ZikrCard = ({ item, date, onSaved }: Props) => {
  const { format } = useSettings();
  const { zikr } = item;
  const [count, setCount] = useState(item.count);
  const [saving, setSaving] = useState(false);
  const pending = useRef(0);
  const timer = useRef<number | null>(null);

  // لو الداتا اتحدثت من برّه (تغيير اليوم مثلاً)
  useEffect(() => {
    if (pending.current === 0) setCount(item.count);
  }, [item.count]);

  const flush = useCallback(async () => {
    if (timer.current) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
    const amount = pending.current;
    if (amount <= 0) return;
    pending.current = 0;
    setSaving(true);
    try {
      const res = await AzkarLogServices.add({ azkarItemId: zikr.id, date, count: amount });
      onSaved?.(zikr.id, res.total);
    } catch (err) {
      // نرجّع العدد اللي ماتحفظش عشان مايضيعش
      pending.current += amount;
      toast.error(getErrorMessage(err, "تعذر حفظ الذكر"));
    } finally {
      setSaving(false);
    }
  }, [zikr.id, date, onSaved]);

  // نحفظ اللي فاضل لو المستخدم خرج من الصفحة
  const flushRef = useRef(flush);
  flushRef.current = flush;
  useEffect(() => () => void flushRef.current(), []);

  const done = count >= zikr.repeatCount;

  const tap = () => {
    if (done) return;
    const next = count + 1;
    setCount(next);
    pending.current += 1;

    if (next >= zikr.repeatCount) {
      if (navigator.vibrate) navigator.vibrate(60);
      flush();
      return;
    }
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, SAVE_DELAY_MS);
  };

  const pct = Math.min(100, Math.round((count / Math.max(1, zikr.repeatCount)) * 100));

  return (
    <article className={`w-zikr-card ${done ? "done" : ""}`}>
      {(zikr.title || zikr.isMine) && (
        <header className="w-zikr-head">
          {zikr.title && <strong>{zikr.title}</strong>}
          {zikr.isMine && <span className="w-mine-badge">خاص بيك</span>}
        </header>
      )}

      <p className="w-zikr-text">{zikr.text}</p>

      {zikr.virtue && <p className="w-zikr-virtue">✨ {zikr.virtue}</p>}

      <footer className="w-zikr-foot">
        <div className="w-zikr-meta">
          {zikr.reference && <small>📚 {zikr.reference}</small>}
          <small>
            التكرار: {format.number(zikr.repeatCount)} {zikr.repeatCount === 1 ? "مرة" : "مرات"}
          </small>
        </div>

        <button
          type="button"
          className="w-counter-btn"
          onClick={tap}
          disabled={done}
          style={{ "--progress": `${pct}%` } as React.CSSProperties}
          aria-label={done ? "تم" : "اضغط مع كل مرة"}
        >
          <span>
            {done ? "✓" : `${format.number(count)}/${format.number(zikr.repeatCount)}`}
          </span>
        </button>
      </footer>
      {saving && <span className="w-saving-dot" aria-hidden />}
    </article>
  );
};

export default ZikrCard;
