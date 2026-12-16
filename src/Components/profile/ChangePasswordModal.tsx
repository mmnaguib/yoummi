import React, { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import { useAuth } from "../../Context/AuthContext";
import ProfileServices from "../../Services/ProfileServices";
import { getErrorMessage } from "../../Utils/apiError";

interface Props {
  open: boolean;
  onClose: () => void;
}

const MIN_LENGTH = 8;

/** قوة كلمة المرور: بنعرضها كشريط تحت الحقل */
function passwordStrength(pw: string) {
  let score = 0;
  if (pw.length >= MIN_LENGTH) score++;
  if (pw.length >= 12) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;

  if (score <= 1) return { level: 1, label: "ضعيفة" };
  if (score <= 3) return { level: 2, label: "متوسطة" };
  return { level: 3, label: "قوية" };
}

const EMPTY = { current: "", next: "", confirm: "" };

const ChangePasswordModal = ({ open, onClose }: Props) => {
  const { updateUser } = useAuth();
  const [form, setForm] = useState(EMPTY);
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const firstInput = useRef<HTMLInputElement>(null);

  // كل ما البوب يفتح نبدأ من الأول، ونقفله بزرار Esc
  useEffect(() => {
    if (!open) return;
    setForm(EMPTY);
    setError("");
    setShow(false);
    firstInput.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const set = (key: keyof typeof EMPTY) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const strength = passwordStrength(form.next);
  const mismatch = form.confirm.length > 0 && form.confirm !== form.next;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (form.next.length < MIN_LENGTH) return setError(`كلمة المرور الجديدة لازم تكون ${MIN_LENGTH} حروف على الأقل`);
    if (!/\d/.test(form.next) || !/[a-z]/.test(form.next))
      return setError("كلمة المرور لازم يكون فيها حرف إنجليزي صغير ورقم على الأقل");
    if (form.next !== form.confirm) return setError("تأكيد كلمة المرور مش مطابق");
    if (form.next === form.current) return setError("كلمة المرور الجديدة لازم تكون مختلفة عن الحالية");

    setSaving(true);
    try {
      const res = await ProfileServices.changePassword({
        currentPassword: form.current,
        newPassword: form.next,
      });
      updateUser(res.user);
      toast.success(res.message || "تم تغيير كلمة المرور");
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, "تعذر تغيير كلمة المرور"));
    } finally {
      setSaving(false);
    }
  };

  const inputType = show ? "text" : "password";

  return (
    <div className="modal-backdrop" onMouseDown={() => !saving && onClose()}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="change-password-title"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <header className="modal-header">
          <div className="modal-icon" aria-hidden>
            🔒
          </div>
          <div>
            <h2 id="change-password-title">تغيير كلمة المرور</h2>
            <p className="muted">هتفضل مسجل دخول على الجهاز ده بعد التغيير.</p>
          </div>
          <button type="button" className="modal-close" onClick={onClose} disabled={saving} aria-label="إغلاق">
            ×
          </button>
        </header>

        <form className="habit-form" onSubmit={handleSubmit}>
          <label className="field">
            <span className="field-label">كلمة المرور الحالية</span>
            <input
              ref={firstInput}
              type={inputType}
              dir="ltr"
              autoComplete="current-password"
              required
              value={form.current}
              onChange={set("current")}
            />
          </label>

          <label className="field">
            <span className="field-label">كلمة المرور الجديدة</span>
            <input
              type={inputType}
              dir="ltr"
              autoComplete="new-password"
              required
              minLength={MIN_LENGTH}
              value={form.next}
              onChange={set("next")}
            />
            {form.next && (
              <div className={`pw-strength level-${strength.level}`}>
                <div className="pw-strength-bars">
                  <span />
                  <span />
                  <span />
                </div>
                <small>{strength.label}</small>
              </div>
            )}
            <small className="field-hint">
              {MIN_LENGTH} حروف على الأقل، وفيها حرف إنجليزي صغير ورقم.
            </small>
          </label>

          <label className="field">
            <span className="field-label">تأكيد كلمة المرور الجديدة</span>
            <input
              type={inputType}
              dir="ltr"
              autoComplete="new-password"
              required
              className={mismatch ? "invalid" : ""}
              value={form.confirm}
              onChange={set("confirm")}
            />
            {mismatch && <small className="field-error">مش مطابقة لكلمة المرور الجديدة</small>}
          </label>

          <label className="checkbox-field">
            <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
            إظهار كلمات المرور
          </label>

          {error && (
            <div role="alert" className="form-error">
              {error}
            </div>
          )}

          <div className="modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
              إلغاء
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "جاري الحفظ..." : "تغيير كلمة المرور"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ChangePasswordModal;
