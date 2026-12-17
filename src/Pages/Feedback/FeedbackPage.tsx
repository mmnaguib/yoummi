import React, { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import { ImagePlus, Trash2, X } from "lucide-react";
import { useSettings } from "../../Context/SettingsContext";
import { OpinionDto, OpinionType } from "../../interfaces/Opinion";
import { OpinionServices } from "../../Services/OpinionServices";
import { getErrorMessage } from "../../Utils/apiError";
import { resolveImageUrl } from "../../Utils/imageUrl";
import {
  IMAGE_ACCEPT,
  MAX_IMAGE_MB,
  OPINION_TYPES,
  opinionStatusIcon,
  opinionStatusLabel,
  opinionTypeIcon,
  opinionTypeLabel,
} from "../../Utils/opinions";
import "../../assets/styles/habits.css";
import "../../assets/styles/worship.css";
import "../../assets/styles/planner.css";
import "../../assets/styles/admin.css";

const EMPTY = { title: "", description: "", type: "Opinion" as OpinionType, rating: 0 };

/** رايك يهمنا: المستخدم يبعت رأي/اقتراح/شكوى ويتابع ردود الإدارة */
const FeedbackPage = () => {
  const { format } = useSettings();
  const [form, setForm] = useState(EMPTY);
  const [image, setImage] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [list, setList] = useState<OpinionDto[]>([]);
  const [loading, setLoading] = useState(true);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      setList(await OpinionServices.getMine());
    } catch (err) {
      toast.error(getErrorMessage(err, "تعذر تحميل آرائك"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // نمسح رابط المعاينة من الذاكرة لما الصورة تتغير
  useEffect(() => {
    if (!image) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(image);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [image]);

  const pickImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!IMAGE_ACCEPT.split(",").includes(file.type)) {
      toast.error("الصورة لازم تكون JPG أو PNG أو WEBP");
      return;
    }
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
      toast.error(`الصورة أكبر من ${MAX_IMAGE_MB} ميجا`);
      return;
    }
    setImage(file);
  };

  const canSubmit = form.title.trim() && form.description.trim() && !saving;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setSaving(true);
    try {
      const res = await OpinionServices.add({
        title: form.title.trim(),
        description: form.description.trim(),
        type: form.type,
        rating: form.rating || null,
        image,
      });
      toast.success(res.message);
      setForm({ ...EMPTY, type: form.type });
      setImage(null);
      setList((prev) => [res.opinion, ...prev]);
    } catch (err) {
      toast.error(getErrorMessage(err, "تعذر الإرسال"));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (o: OpinionDto) => {
    if (!window.confirm(`حذف "${o.title}"؟`)) return;
    try {
      const res = await OpinionServices.remove(o.id);
      toast.success(res.message);
      setList((prev) => prev.filter((x) => x.id !== o.id));
    } catch (err) {
      toast.error(getErrorMessage(err, "تعذر الحذف"));
    }
  };

  const currentType = OPINION_TYPES.find((t) => t.value === form.type)!;

  return (
    <div className="page w-page p-page fb-page">
      <header className="page-header">
        <div>
          <h1>💚 رايك يهمنا</h1>
          <p className="muted">قولّنا رأيك، اقترح فكرة، أو بلّغ عن مشكلة — وهنرد عليك هنا</p>
        </div>
      </header>

      <div className="w-two-cols fb-cols">
        {/* ===== الفورم ===== */}
        <form className="card habit-form w-col-side fb-form" onSubmit={submit}>
          <h3 className="w-section-title">✍️ ابعت لنا</h3>

          <div className="fb-types" role="radiogroup" aria-label="النوع">
            {OPINION_TYPES.map((t) => (
              <button
                key={t.value}
                type="button"
                role="radio"
                aria-checked={form.type === t.value}
                className={`fb-type ${form.type === t.value ? "selected" : ""}`}
                onClick={() => setForm({ ...form, type: t.value })}
              >
                <span aria-hidden>{t.icon}</span>
                {t.label}
              </button>
            ))}
          </div>
          <p className="muted fb-hint">{currentType.hint}</p>

          <label className="field">
            <span className="field-label">العنوان</span>
            <input
              type="text"
              value={form.title}
              maxLength={150}
              required
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder={form.type === "Complaint" ? "مثلاً: الإشعارات مش بتوصل" : "باختصار..."}
            />
          </label>

          <label className="field">
            <span className="field-label">التفاصيل</span>
            <textarea
              className="w-textarea"
              rows={5}
              value={form.description}
              maxLength={2000}
              required
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
            <small className="fb-counter muted">{format.number(form.description.length)} / {format.number(2000)}</small>
          </label>

          <div className="field">
            <span className="field-label">
              تقييمك للتطبيق <span className="optional">(اختياري)</span>
            </span>
            <div className="fb-stars" role="radiogroup" aria-label="التقييم">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={form.rating === n}
                  aria-label={`${n} من ٥`}
                  className={n <= form.rating ? "on" : ""}
                  onClick={() => setForm({ ...form, rating: form.rating === n ? 0 : n })}
                >
                  ★
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <span className="field-label">
              صورة توضيحية <span className="optional">(اختياري، لحد {format.number(MAX_IMAGE_MB)} ميجا)</span>
            </span>
            <input ref={fileRef} type="file" accept={IMAGE_ACCEPT} hidden onChange={pickImage} />
            {preview ? (
              <div className="fb-preview">
                <img src={preview} alt="معاينة الصورة" />
                <button type="button" className="fb-preview-remove" onClick={() => setImage(null)} aria-label="شيل الصورة">
                  <X size={16} />
                </button>
              </div>
            ) : (
              <button type="button" className="fb-upload" onClick={() => fileRef.current?.click()}>
                <ImagePlus size={18} /> ارفع صورة (سكرين شوت مثلاً)
              </button>
            )}
          </div>

          <button type="submit" className="btn btn-primary" disabled={!canSubmit}>
            {saving ? "جاري الإرسال..." : "إرسال"}
          </button>
        </form>

        {/* ===== اللي بعته قبل كده ===== */}
        <section className="w-col-main">
          <div className="card">
            <h3 className="w-section-title">
              اللي بعته قبل كده <span>{format.number(list.length)}</span>
            </h3>

            {loading ? (
              <p className="muted">جاري التحميل...</p>
            ) : list.length === 0 ? (
              <div className="p-empty">
                <span aria-hidden>💌</span>
                <p>لسه مابعتش حاجة. رأيك بيفرق معانا!</p>
              </div>
            ) : (
              <ul className="fb-list">
                {list.map((o) => (
                  <li key={o.id} className="fb-item">
                    <div className="fb-item-head">
                      <span className={`fb-type-badge t-${o.type}`}>
                        {opinionTypeIcon(o.type)} {opinionTypeLabel(o.type)}
                      </span>
                      <span className={`fb-status s-${o.status}`}>
                        {opinionStatusIcon(o.status)} {opinionStatusLabel(o.status)}
                      </span>
                      {o.status === "Pending" && (
                        <button type="button" className="fb-icon-btn" onClick={() => remove(o)} aria-label="حذف" title="حذف">
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>

                    <strong className="fb-item-title">{o.title}</strong>
                    <p className="fb-item-text">{o.description}</p>

                    {o.imageUrl && (
                      <a href={resolveImageUrl(o.imageUrl) ?? "#"} target="_blank" rel="noreferrer" className="fb-thumb">
                        <img src={resolveImageUrl(o.imageUrl) ?? ""} alt="الصورة المرفقة" loading="lazy" />
                      </a>
                    )}

                    <small className="muted">
                      {format.dateTime(o.createdAt)}
                      {o.rating ? ` · ${"★".repeat(o.rating)}` : ""}
                    </small>

                    {o.adminReply && (
                      <div className="fb-reply">
                        <div className="fb-reply-head">
                          💬 رد فريق يومي
                          {o.repliedAt && <small className="muted"> · {format.dateTime(o.repliedAt)}</small>}
                        </div>
                        <p>{o.adminReply}</p>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default FeedbackPage;
