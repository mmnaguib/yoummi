import React, { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { useSettings } from "../../Context/SettingsContext";
import { AzkarCategory, AzkarItemDto, CreateAzkarItemDto } from "../../interfaces/Azkar";
import { CreatePrayerItemDto, PrayerItemDto } from "../../interfaces/Prayer";
import { AzkarItemServices } from "../../Services/AzkarServices";
import { PrayerItemServices } from "../../Services/PrayerServices";
import { getErrorMessage } from "../../Utils/apiError";
import {
  ADMIN_AZKAR_CATEGORIES,
  azkarCategoryIcon,
  azkarCategoryLabel,
  PRAYER_SLOT_OPTIONS,
  PRAYER_TYPE_OPTIONS,
  prayerTypeLabel,
  slotIcon,
} from "../../Utils/worship";
import "../../assets/styles/habits.css";
import "../../assets/styles/worship.css";

type Tab = "prayers" | "azkar";

/**
 * إدارة العبادات (سوبر أدمن بس): إضافة صلوات وأذكار عامة وعرضها.
 * مفيش تعديل ولا حذف.
 */
const WorshipAdminPage = () => {
  const [tab, setTab] = useState<Tab>("azkar");

  return (
    <div className="page w-page">
      <header className="page-header">
        <div>
          <h1>⚙️ إدارة الصلوات والأذكار</h1>
          <p className="muted">اللي بتضيفه هنا بيظهر لكل المستخدمين — إضافة وعرض بس، والعناصر "الثابتة" جاية من الكود ومحدش يعدّلها</p>
        </div>
      </header>

      <div className="filter-chips w-tabs">
        <button type="button" className={`chip ${tab === "azkar" ? "selected" : ""}`} onClick={() => setTab("azkar")}>
          🤲 الأذكار
        </button>
        <button type="button" className={`chip ${tab === "prayers" ? "selected" : ""}`} onClick={() => setTab("prayers")}>
          🕌 الصلوات
        </button>
      </div>

      {tab === "prayers" ? <PrayersAdmin /> : <AzkarAdmin />}
    </div>
  );
};

// ================== الصلوات ==================

const EMPTY_PRAYER: CreatePrayerItemDto = { name: "", type: "Sunnah", slot: "Fajr", rakaat: 2, description: "", sortNumber: 0 };

const PrayersAdmin = () => {
  const { format } = useSettings();
  const [items, setItems] = useState<PrayerItemDto[]>([]);
  const [form, setForm] = useState<CreatePrayerItemDto>(EMPTY_PRAYER);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    PrayerItemServices.getAll()
      .then(setItems)
      .catch((err) => toast.error(getErrorMessage(err, "تعذر تحميل الصلوات")));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || saving) return;
    setSaving(true);
    try {
      const res = await PrayerItemServices.add({ ...form, name: form.name.trim(), description: form.description?.trim() || null });
      toast.success(res.message);
      setForm(EMPTY_PRAYER);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, "تعذر إضافة الصلاة"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-two-cols">
      <form className="card habit-form w-col-side" onSubmit={submit}>
        <h3 className="w-section-title">➕ صلاة جديدة</h3>

        <label className="field">
          <span className="field-label">الاسم</span>
          <input
            type="text"
            value={form.name}
            maxLength={100}
            required
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="مثلاً: صلاة الاستخارة"
          />
        </label>

        <div className="field-row">
          <label className="field">
            <span className="field-label">النوع</span>
            <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as CreatePrayerItemDto["type"] })}>
              {PRAYER_TYPE_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field-label">الوقت</span>
            <select value={form.slot} onChange={(e) => setForm({ ...form, slot: e.target.value as CreatePrayerItemDto["slot"] })}>
              {PRAYER_SLOT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.icon} {o.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="field-row">
          <label className="field">
            <span className="field-label">عدد الركعات</span>
            <input
              type="number"
              min={0}
              max={100}
              value={form.rakaat}
              onChange={(e) => setForm({ ...form, rakaat: Math.max(0, Number(e.target.value) || 0) })}
            />
          </label>
          <label className="field">
            <span className="field-label">
              الترتيب <span className="optional">(0 = الآخر)</span>
            </span>
            <input
              type="number"
              min={0}
              value={form.sortNumber ?? 0}
              onChange={(e) => setForm({ ...form, sortNumber: Math.max(0, Number(e.target.value) || 0) })}
            />
          </label>
        </div>

        <label className="field">
          <span className="field-label">
            وصف <span className="optional">(اختياري)</span>
          </span>
          <input
            type="text"
            value={form.description ?? ""}
            maxLength={500}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </label>

        <button type="submit" className="btn btn-primary" disabled={saving || !form.name.trim()}>
          {saving ? "جاري الإضافة..." : "إضافة الصلاة"}
        </button>
      </form>

      <section className="card w-col-main">
        <h3 className="w-section-title">
          الصلوات الموجودة <span>{format.number(items.length)}</span>
        </h3>
        <ul className="w-admin-list">
          {items.map((p) => (
            <li key={p.id}>
              <span aria-hidden>{slotIcon(p.slot)}</span>
              <div>
                <strong>
                  {p.name} {p.isFixed && <span className="w-fixed-badge">ثابت</span>}
                </strong>
                <small>
                  {prayerTypeLabel(p.type)}
                  {p.rakaat > 0 && ` · ${format.number(p.rakaat)} ركعات`} · ترتيب {format.number(p.sortNumber)}
                </small>
                {p.description && <small>{p.description}</small>}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};

// ================== الأذكار ==================

const EMPTY_ZIKR: CreateAzkarItemDto = {
  title: "",
  text: "",
  category: "Morning",
  repeatCount: 1,
  virtue: "",
  reference: "",
  sortNumber: 0,
};

const AzkarAdmin = () => {
  const { format } = useSettings();
  const [filter, setFilter] = useState<AzkarCategory>("Morning");
  const [items, setItems] = useState<AzkarItemDto[]>([]);
  const [form, setForm] = useState<CreateAzkarItemDto>(EMPTY_ZIKR);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    AzkarItemServices.getAll(filter)
      .then((list) => setItems(list.filter((i) => !i.isMine)))
      .catch((err) => toast.error(getErrorMessage(err, "تعذر تحميل الأذكار")));
  }, [filter]);

  useEffect(() => {
    load();
  }, [load]);

  const clean = (v?: string | null) => (v && v.trim() ? v.trim() : null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.text.trim() || saving) return;
    setSaving(true);
    try {
      const res = await AzkarItemServices.add({
        ...form,
        text: form.text.trim(),
        title: clean(form.title),
        virtue: clean(form.virtue),
        reference: clean(form.reference),
      });
      toast.success(res.message);
      // نسيب التصنيف والتكرار زي ما هم عشان لو بيضيف كذا ذكر ورا بعض
      setForm({ ...EMPTY_ZIKR, category: form.category, repeatCount: form.repeatCount });
      setFilter(form.category);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, "تعذر إضافة الذكر"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-two-cols">
      <form className="card habit-form w-col-side" onSubmit={submit}>
        <h3 className="w-section-title">➕ ذكر جديد</h3>

        <label className="field">
          <span className="field-label">نص الذكر</span>
          <textarea
            className="w-textarea"
            rows={4}
            value={form.text}
            maxLength={2000}
            required
            onChange={(e) => setForm({ ...form, text: e.target.value })}
          />
        </label>

        <div className="field-row">
          <label className="field">
            <span className="field-label">التصنيف</span>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value as AzkarCategory })}
            >
              {ADMIN_AZKAR_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.icon} {c.label}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field-label">التكرار</span>
            <input
              type="number"
              min={1}
              max={10000}
              value={form.repeatCount}
              onChange={(e) => setForm({ ...form, repeatCount: Math.max(1, Number(e.target.value) || 1) })}
            />
          </label>
        </div>

        <label className="field">
          <span className="field-label">
            عنوان <span className="optional">(اختياري، زي: آية الكرسي)</span>
          </span>
          <input type="text" value={form.title ?? ""} maxLength={100} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </label>

        <label className="field">
          <span className="field-label">
            الفضل <span className="optional">(اختياري)</span>
          </span>
          <input type="text" value={form.virtue ?? ""} maxLength={1000} onChange={(e) => setForm({ ...form, virtue: e.target.value })} />
        </label>

        <div className="field-row">
          <label className="field">
            <span className="field-label">
              المصدر <span className="optional">(اختياري)</span>
            </span>
            <input
              type="text"
              value={form.reference ?? ""}
              maxLength={200}
              onChange={(e) => setForm({ ...form, reference: e.target.value })}
              placeholder="البخاري، مسلم..."
            />
          </label>
          <label className="field">
            <span className="field-label">
              الترتيب <span className="optional">(0 = الآخر)</span>
            </span>
            <input
              type="number"
              min={0}
              value={form.sortNumber ?? 0}
              onChange={(e) => setForm({ ...form, sortNumber: Math.max(0, Number(e.target.value) || 0) })}
            />
          </label>
        </div>

        <button type="submit" className="btn btn-primary" disabled={saving || !form.text.trim()}>
          {saving ? "جاري الإضافة..." : "إضافة الذكر"}
        </button>
      </form>

      <section className="card w-col-main">
        <div className="filter-chips w-tabs">
          {ADMIN_AZKAR_CATEGORIES.map((c) => (
            <button
              key={c.value}
              type="button"
              className={`chip ${filter === c.value ? "selected" : ""}`}
              onClick={() => setFilter(c.value)}
            >
              {c.icon} {c.label}
            </button>
          ))}
        </div>

        <h3 className="w-section-title">
          {azkarCategoryIcon(filter)} {azkarCategoryLabel(filter)} <span>{format.number(items.length)}</span>
        </h3>
        {items.length === 0 ? (
          <p className="muted">مفيش أذكار في التصنيف ده.</p>
        ) : (
          <ul className="w-admin-list">
            {items.map((z) => (
              <li key={z.id}>
                <span className="w-admin-num">{format.number(z.sortNumber)}</span>
                <div>
                  {(z.title || z.isFixed) && (
                    <strong>
                      {z.title} {z.isFixed && <span className="w-fixed-badge">ثابت</span>}
                    </strong>
                  )}
                  <p className="w-admin-text">{z.text}</p>
                  <small>
                    ×{format.number(z.repeatCount)}
                    {z.reference && ` · ${z.reference}`}
                  </small>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};

export default WorshipAdminPage;
