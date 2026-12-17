import React, { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import { Search } from "lucide-react";
import Avatar from "../../Components/common/Avatar";
import Modal from "../../Components/common/Modal";
import Pagination from "../../Components/common/Pagination";
import { useSettings } from "../../Context/SettingsContext";
import { PagedResult } from "../../interfaces/Admin";
import { AdminOpinionDto, OpinionStatus, OpinionType } from "../../interfaces/Opinion";
import { AdminServices } from "../../Services/AdminServices";
import { getErrorMessage } from "../../Utils/apiError";
import { resolveImageUrl } from "../../Utils/imageUrl";
import {
  OPINION_STATUSES,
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

const PAGE_SIZE = 20;
const SEARCH_DELAY_MS = 350;

/** إدارة "رايك يهمنا" (سوبر أدمن): فلترة، رد، تغيير حالة، حذف */
const AdminOpinionsPage = () => {
  const { format } = useSettings();
  const n = format.number;
  const [params, setParams] = useSearchParams();
  const type = (params.get("type") as OpinionType) || undefined;
  const status = (params.get("status") as OpinionStatus) || undefined;
  const page = Math.max(1, Number(params.get("page")) || 1);

  const [data, setData] = useState<PagedResult<AdminOpinionDto> | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [open, setOpen] = useState<AdminOpinionDto | null>(null);

  /** أي تغيير في الفلاتر يرجّعنا لأول صفحة */
  const setParam = (key: string, value?: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    setParams(next);
  };

  useEffect(() => {
    const id = window.setTimeout(() => setDebounced(search), SEARCH_DELAY_MS);
    return () => window.clearTimeout(id);
  }, [search]);

  // بحث جديد يبدأ من أول صفحة (مش أول تحميل، عشان لينك ?page=2 يفضل شغال)
  const lastSearch = useRef(debounced);
  useEffect(() => {
    if (lastSearch.current === debounced) return;
    lastSearch.current = debounced;
    if (params.get("page")) {
      const next = new URLSearchParams(params);
      next.delete("page");
      setParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await AdminServices.getOpinions({ type, status, search: debounced, page, pageSize: PAGE_SIZE }));
    } catch (err) {
      toast.error(getErrorMessage(err, "تعذر تحميل الآراء"));
    } finally {
      setLoading(false);
    }
  }, [type, status, debounced, page]);

  useEffect(() => {
    load();
  }, [load]);

  /** بعد أي تعديل من البوب أب نحدّث العنصر في القائمة من غير ما نعيد التحميل */
  const onUpdated = (o: AdminOpinionDto) => {
    setOpen(o);
    setData((d) => (d ? { ...d, items: d.items.map((x) => (x.id === o.id ? o : x)) } : d));
  };

  const onDeleted = () => {
    setOpen(null);
    load();
  };

  return (
    <div className="page w-page p-page adm-page">
      <header className="page-header">
        <div>
          <h1>💬 رايك يهمنا — الإدارة</h1>
          <p className="muted">
            <Link to="/admin">← لوحة الإدارة</Link>
            {data && ` · ${n(data.total)} نتيجة`}
          </p>
        </div>
        <label className="n-search">
          <Search size={16} aria-hidden />
          <input type="search" placeholder="عنوان، تفاصيل، اسم أو إيميل" value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
      </header>

      <div className="p-filters adm-filters">
        <div className="filter-chips">
          <button type="button" className={`chip ${!status ? "selected" : ""}`} onClick={() => setParam("status")}>
            كل الحالات
          </button>
          {OPINION_STATUSES.map((s) => (
            <button
              key={s.value}
              type="button"
              className={`chip ${status === s.value ? "selected" : ""}`}
              onClick={() => setParam("status", s.value)}
            >
              {s.icon} {s.label}
            </button>
          ))}
        </div>
        <div className="filter-chips">
          <button type="button" className={`chip ${!type ? "selected" : ""}`} onClick={() => setParam("type")}>
            كل الأنواع
          </button>
          {OPINION_TYPES.map((t) => (
            <button
              key={t.value}
              type="button"
              className={`chip ${type === t.value ? "selected" : ""}`}
              onClick={() => setParam("type", t.value)}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>
      </div>

      {loading && !data ? (
        <p className="muted">جاري التحميل...</p>
      ) : !data || data.items.length === 0 ? (
        <div className="card p-empty">
          <span aria-hidden>📭</span>
          <p>{debounced || type || status ? "مفيش نتايج بالفلاتر دي." : "لسه محدش بعت رأي."}</p>
        </div>
      ) : (
        <ul className="adm-op-list">
          {data.items.map((o) => (
            <li key={o.id}>
              <button type="button" className={`card adm-op ${o.status === "Pending" ? "is-new" : ""}`} onClick={() => setOpen(o)}>
                <div className="adm-op-head">
                  <Avatar name={o.userName} imageUrl={o.userImageUrl} size={34} />
                  <div className="adm-op-user">
                    <strong>{o.userName || "—"}</strong>
                    <small className="muted">{format.dateTime(o.createdAt)}</small>
                  </div>
                  <span className={`fb-type-badge t-${o.type}`}>
                    {opinionTypeIcon(o.type)} {opinionTypeLabel(o.type)}
                  </span>
                  <span className={`fb-status s-${o.status}`}>
                    {opinionStatusIcon(o.status)} {opinionStatusLabel(o.status)}
                  </span>
                </div>
                <strong className="fb-item-title">{o.title}</strong>
                <p className="fb-item-text adm-clamp">{o.description}</p>
                <small className="muted">
                  {o.rating ? `${"★".repeat(o.rating)} · ` : ""}
                  {o.imageUrl ? "📎 فيه صورة · " : ""}
                  {o.adminReply ? `رد ${o.repliedByName ?? ""}` : "مفيش رد لسه"}
                </small>
              </button>
            </li>
          ))}
        </ul>
      )}

      {data && <Pagination page={data.page} totalPages={data.totalPages} onChange={(p) => setParam("page", String(p))} />}

      {open && <OpinionModal opinion={open} onClose={() => setOpen(null)} onUpdated={onUpdated} onDeleted={onDeleted} />}
    </div>
  );
};

// ================== البوب أب ==================

interface ModalProps {
  opinion: AdminOpinionDto;
  onClose: () => void;
  onUpdated: (o: AdminOpinionDto) => void;
  onDeleted: () => void;
}

const OpinionModal = ({ opinion: o, onClose, onUpdated, onDeleted }: ModalProps) => {
  const { format } = useSettings();
  const [reply, setReply] = useState(o.adminReply ?? "");
  const [busy, setBusy] = useState(false);

  useEffect(() => setReply(o.adminReply ?? ""), [o.id, o.adminReply]);

  const act = async (fn: () => Promise<{ message: string; opinion?: AdminOpinionDto }>) => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fn();
      toast.success(res.message);
      if (res.opinion) onUpdated(res.opinion);
      return true;
    } catch (err) {
      toast.error(getErrorMessage(err, "حصلت مشكلة"));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const sendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reply.trim()) return;
    act(() => AdminServices.reply(o.id, reply.trim()));
  };

  const remove = async () => {
    if (!window.confirm(`حذف "${o.title}" نهائياً؟`)) return;
    if (await act(() => AdminServices.removeOpinion(o.id))) onDeleted();
  };

  const image = resolveImageUrl(o.imageUrl);

  return (
    <Modal title={o.title} icon={opinionTypeIcon(o.type)} onClose={onClose} wide>
      <div className="adm-modal">
        <div className="adm-op-head">
          <Avatar name={o.userName} imageUrl={o.userImageUrl} size={40} />
          <div className="adm-op-user">
            <strong>{o.userName || "—"}</strong>
            <small dir="ltr" className="muted">
              {o.userEmail}
            </small>
          </div>
          <span className={`fb-type-badge t-${o.type}`}>{opinionTypeLabel(o.type)}</span>
        </div>

        <p className="fb-item-text">{o.description}</p>

        {image && (
          <a href={image} target="_blank" rel="noreferrer" className="fb-thumb large">
            <img src={image} alt="الصورة المرفقة" />
          </a>
        )}

        <small className="muted">
          اتبعت {format.dateTime(o.createdAt)}
          {o.rating ? ` · التقييم ${"★".repeat(o.rating)}` : ""}
        </small>

        {/* الحالة */}
        <div className="field">
          <span className="field-label">الحالة</span>
          <div className="filter-chips">
            {OPINION_STATUSES.map((s) => (
              <button
                key={s.value}
                type="button"
                disabled={busy || (s.value === "Replied" && !o.adminReply)}
                className={`chip ${o.status === s.value ? "selected" : ""}`}
                onClick={() => o.status !== s.value && act(() => AdminServices.setStatus(o.id, s.value))}
                title={s.value === "Replied" && !o.adminReply ? "اكتب رد الأول" : undefined}
              >
                {s.icon} {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* الرد */}
        <form className="habit-form adm-reply-form" onSubmit={sendReply}>
          <label className="field">
            <span className="field-label">
              {o.adminReply ? "ردك (تقدر تعدّله)" : "اكتب رد"}
              {o.repliedAt && (
                <span className="optional">
                  {" "}
                  — آخر رد {o.repliedByName ? `من ${o.repliedByName} ` : ""}
                  {format.dateTime(o.repliedAt)}
                </span>
              )}
            </span>
            <textarea
              className="w-textarea"
              rows={4}
              maxLength={2000}
              value={reply}
              onChange={(e) => setReply(e.target.value)}
              placeholder="الرد هيظهر للمستخدم في صفحة رايك يهمنا، وهيوصله إشعار لو مفعّلها"
            />
          </label>
          <div className="adm-modal-actions">
            <button type="button" className="btn btn-danger btn-sm" onClick={remove} disabled={busy}>
              حذف
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={busy || !reply.trim() || reply.trim() === (o.adminReply ?? "")}
            >
              {busy ? "جاري..." : o.adminReply ? "تحديث الرد" : "إرسال الرد"}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
};

export default AdminOpinionsPage;
