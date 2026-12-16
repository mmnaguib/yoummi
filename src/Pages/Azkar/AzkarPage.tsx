import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import ZikrCard from "../../Components/azkar/ZikrCard";
import { useSettings } from "../../Context/SettingsContext";
import { AzkarCategory, AzkarDayDto } from "../../interfaces/Azkar";
import { AzkarItemServices, AzkarLogServices } from "../../Services/AzkarServices";
import { getErrorMessage } from "../../Utils/apiError";
import { useToday } from "../../Utils/useToday";
import { AZKAR_CATEGORY_OPTIONS, azkarCategoryLabel, currentAzkarCategory } from "../../Utils/worship";
import "../../assets/styles/habits.css";
import "../../assets/styles/worship.css";

const VALID = AZKAR_CATEGORY_OPTIONS.map((c) => c.value);

/** صفحة أذكاري: تبويب لكل تصنيف، والافتراضي أذكار الوقت الحالي (صباح/مساء/نوم) */
const AzkarPage = () => {
  const { settings, format } = useSettings();
  const today = useToday();
  const [params, setParams] = useSearchParams();

  const fromUrl = params.get("category") as AzkarCategory | null;
  const auto = useMemo(() => currentAzkarCategory(settings), [settings]);
  const category: AzkarCategory = fromUrl && VALID.includes(fromUrl) ? fromUrl : auto;

  const [day, setDay] = useState<AzkarDayDto | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setDay(await AzkarLogServices.getDay(today, category));
    } catch (err) {
      toast.error(getErrorMessage(err, "تعذر تحميل الأذكار"));
    } finally {
      setLoading(false);
    }
  }, [today, category]);

  useEffect(() => {
    load();
  }, [load]);

  // بعد حفظ أي ذكر: نحدّث العدد محلياً من غير ما نعيد تحميل الصفحة
  const onSaved = useCallback((id: number, total: number) => {
    setDay((d) => {
      if (!d) return d;
      const items = d.items.map((i) =>
        i.zikr.id === id ? { ...i, count: total, isCompleted: total >= i.zikr.repeatCount } : i,
      );
      return { ...d, items, completed: items.filter((i) => i.isCompleted).length };
    });
  }, []);

  const n = format.number;
  const pct = day && day.total ? Math.round((day.completed / day.total) * 100) : 0;

  return (
    <div className="page w-page">
      <header className="page-header">
        <div>
          <h1>🤲 أذكاري</h1>
          <p className="muted">
            {category === auto ? "أذكار الوقت ده" : azkarCategoryLabel(category)} · {format.date(today, { weekday: true })}
          </p>
        </div>
        <Link to="/azkar/tasbeeh" className="btn btn-primary">
          📿 السبحة الإلكترونية
        </Link>
      </header>

      <div className="filter-chips w-tabs">
        {AZKAR_CATEGORY_OPTIONS.map((c) => (
          <button
            key={c.value}
            type="button"
            className={`chip ${category === c.value ? "selected" : ""}`}
            onClick={() => setParams({ category: c.value })}
          >
            {c.icon} {c.label}
            {c.value === auto && <small className="w-now-dot" title="وقتها دلوقتي" />}
          </button>
        ))}
      </div>

      {day && day.total > 0 && (
        <div className="card w-progress-card">
          <div className="w-progress-top">
            <strong>{azkarCategoryLabel(category)}</strong>
            <span>
              {n(day.completed)} من {n(day.total)} · {n(pct)}%
            </span>
          </div>
          <div className="w-line-progress">
            <span style={{ width: `${pct}%` }} />
          </div>
          {day.completed === day.total && <p className="w-done-text">ما شاء الله، خلصت {azkarCategoryLabel(category)} 🎉</p>}
        </div>
      )}

      {category === "Custom" && <AddMyZikr onAdded={load} />}

      {loading && !day ? (
        <p className="muted">جاري التحميل...</p>
      ) : !day || day.items.length === 0 ? (
        <div className="card empty-state">
          <p>{category === "Custom" ? "لسه ماضفتش أذكار خاصة بيك." : "مفيش أذكار في التصنيف ده لسه."}</p>
        </div>
      ) : (
        <div className="w-zikr-list">
          {day.items.map((item) => (
            <ZikrCard key={`${day.date}-${item.zikr.id}`} item={item} date={day.date} onSaved={onSaved} />
          ))}
        </div>
      )}
    </div>
  );
};

/** إضافة ذكر خاص بالمستخدم (بيظهر له هو بس، ويقدر يستخدمه في السبحة) */
export const AddMyZikr = ({ onAdded }: { onAdded: () => void }) => {
  const [text, setText] = useState("");
  const [title, setTitle] = useState("");
  const [repeat, setRepeat] = useState(1);
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || saving) return;
    setSaving(true);
    try {
      const res = await AzkarItemServices.addMine({ text: text.trim(), title: title.trim() || null, repeatCount: repeat });
      toast.success(res.message);
      setText("");
      setTitle("");
      setRepeat(1);
      onAdded();
    } catch (err) {
      toast.error(getErrorMessage(err, "تعذر إضافة الذكر"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="card w-form" onSubmit={submit}>
      <h3 className="w-section-title">➕ ضيف ذكر خاص بيك</h3>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="نص الذكر أو الدعاء"
        rows={3}
        maxLength={2000}
        required
      />
      <div className="w-form-row">
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="عنوان (اختياري)" maxLength={100} />
        <label className="w-inline-field">
          <span>التكرار</span>
          <input
            type="number"
            min={1}
            max={10000}
            value={repeat}
            onChange={(e) => setRepeat(Math.max(1, Number(e.target.value) || 1))}
          />
        </label>
        <button type="submit" className="btn btn-primary" disabled={saving || !text.trim()}>
          {saving ? "جاري الحفظ..." : "إضافة"}
        </button>
      </div>
    </form>
  );
};

export default AzkarPage;
