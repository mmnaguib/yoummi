import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "react-toastify";
import Avatar from "../Components/common/Avatar";
import ChangePasswordModal from "../Components/profile/ChangePasswordModal";
import { useAuth } from "../Context/AuthContext";
import SettingsTab from "../Components/profile/SettingsTab";
import NotificationsTab from "../Components/profile/NotificationsTab";
import { useFormatter } from "../Context/SettingsContext";
import { IUser } from "../interfaces/Auth";
import ProfileServices from "../Services/ProfileServices";
import { getErrorMessage } from "../Utils/apiError";
import "../assets/styles/habits.css";
import "../assets/styles/profile.css";

type Tab = "info" | "security" | "settings" | "notifications";

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "info", label: "بياناتي", icon: "👤" },
  { id: "security", label: "الأمان", icon: "🔒" },
  { id: "settings", label: "الإعدادات", icon: "⚙️" },
  { id: "notifications", label: "الإشعارات", icon: "🔔" },
];

const ROLE_LABELS: Record<string, string> = {
  User: "مستخدم",
  Admin: "مشرف",
  SuperAdmin: "مدير عام",
};

const MAX_IMAGE_MB = 3;
const todayIso = () => new Date().toISOString().slice(0, 10);

/* ================== تاب البيانات الشخصية ================== */
const InfoTab = ({ user }: { user: IUser }) => {
  const { updateUser } = useAuth();
  const [name, setName] = useState(user.name ?? "");
  const [userName, setUserName] = useState(user.userName ?? "");
  const [birthDate, setBirthDate] = useState(user.birthDate ?? "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // لو بيانات المستخدم اتحدثت من السيرفر نحدّث الفورم
  useEffect(() => {
    setName(user.name ?? "");
    setUserName(user.userName ?? "");
    setBirthDate(user.birthDate ?? "");
  }, [user.name, user.userName, user.birthDate]);

  const dirty =
    name.trim() !== (user.name ?? "") ||
    userName.trim() !== (user.userName ?? "") ||
    (birthDate || null) !== (user.birthDate || null);

  const reset = () => {
    setName(user.name ?? "");
    setUserName(user.userName ?? "");
    setBirthDate(user.birthDate ?? "");
    setError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (name.trim().length < 3) return setError("الاسم لازم يكون 3 حروف على الأقل");
    if (userName.trim() && !/^[A-Za-z0-9._@+-]+$/.test(userName.trim()))
      return setError("اسم المستخدم يكون بحروف إنجليزية وأرقام و . _ - بس");

    setSaving(true);
    try {
      const res = await ProfileServices.update({
        name: name.trim(),
        userName: userName.trim() || null,
        birthDate: birthDate || null,
      });
      updateUser(res.user);
      toast.success(res.message || "تم حفظ التعديلات");
    } catch (err) {
      setError(getErrorMessage(err, "تعذر حفظ التعديلات"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="card profile-section">
      <header className="section-header">
        <h2>البيانات الشخصية</h2>
        <p className="muted">البيانات دي بتظهر في حسابك داخل الموقع.</p>
      </header>

      <form className="habit-form" onSubmit={handleSubmit}>
        <div className="field-row">
          <label className="field">
            <span className="field-label">الاسم</span>
            <input type="text" value={name} maxLength={50} required onChange={(e) => setName(e.target.value)} />
          </label>

          <label className="field">
            <span className="field-label">اسم المستخدم</span>
            <input
              type="text"
              dir="ltr"
              maxLength={50}
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
            />
          </label>
        </div>

        <div className="field-row">
          <label className="field">
            <span className="field-label">
              البريد الإلكتروني <span className="optional">(لا يمكن تغييره)</span>
            </span>
            <input type="email" dir="ltr" value={user.email ?? ""} readOnly disabled />
          </label>

          <label className="field">
            <span className="field-label">
              تاريخ الميلاد <span className="optional">(اختياري)</span>
            </span>
            <input type="date" max={todayIso()} value={birthDate} onChange={(e) => setBirthDate(e.target.value)} />
          </label>
        </div>

        {error && (
          <div role="alert" className="form-error">
            {error}
          </div>
        )}

        <div className="form-actions">
          <button type="submit" className="btn btn-primary" disabled={saving || !dirty}>
            {saving ? "جاري الحفظ..." : "حفظ التعديلات"}
          </button>
          {dirty && !saving && (
            <button type="button" className="btn btn-secondary" onClick={reset}>
              تراجع
            </button>
          )}
        </div>
      </form>
    </section>
  );
};

/* ================== تاب الأمان ================== */
const SecurityTab = ({ user }: { user: IUser }) => {
  const { logout } = useAuth();
  const format = useFormatter();
  const navigate = useNavigate();
  const [modalOpen, setModalOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <>
      <section className="card profile-section">
        <header className="section-header">
          <h2>كلمة المرور</h2>
          <p className="muted">استخدم كلمة مرور قوية ومختلفة عن باقي حساباتك.</p>
        </header>

        <div className="setting-row">
          <div>
            <strong>تغيير كلمة المرور</strong>
            <p className="muted">هتحتاج كلمة المرور الحالية عشان تغيّرها.</p>
          </div>
          <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}>
            تغيير كلمة المرور
          </button>
        </div>
      </section>

      <section className="card profile-section">
        <header className="section-header">
          <h2>معلومات الحساب</h2>
        </header>

        <dl className="info-grid">
          <div>
            <dt>تاريخ إنشاء الحساب</dt>
            <dd>{format.date(user.createdAt)}</dd>
          </div>
          <div>
            <dt>آخر تسجيل دخول</dt>
            <dd>{format.dateTime(user.lastLoginAt)}</dd>
          </div>
          <div>
            <dt>حالة الحساب</dt>
            <dd>
              <span className={`status-dot ${user.isActive ? "on" : "off"}`} />
              {user.isActive ? "نشط" : "موقوف"}
            </dd>
          </div>
          <div>
            <dt>الصلاحية</dt>
            <dd>{user.roles.map((r) => ROLE_LABELS[r] ?? r).join("، ") || "—"}</dd>
          </div>
        </dl>

        <div className="setting-row danger">
          <div>
            <strong>تسجيل الخروج</strong>
            <p className="muted">هتخرج من حسابك على الجهاز ده.</p>
          </div>
          <button type="button" className="btn btn-danger" onClick={handleLogout}>
            تسجيل الخروج
          </button>
        </div>
      </section>

      <ChangePasswordModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </>
  );
};

/* ================== الصفحة ================== */
const Profile = () => {
  const { user, updateUser } = useAuth();
  const format = useFormatter();
  const [params, setParams] = useSearchParams();
  const fileInput = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const tabParam = params.get("tab") as Tab | null;
  const tab: Tab = tabParam && TABS.some((t) => t.id === tabParam) ? tabParam : "info";
  const selectTab = (id: Tab) => setParams(id === "info" ? {} : { tab: id }, { replace: true });

  if (!user) return null;

  const handleImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // عشان لو اختار نفس الصورة تاني يشتغل
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("الصورة لازم تكون JPG أو PNG أو WEBP");
      return;
    }
    if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
      toast.error(`الصورة أكبر من ${MAX_IMAGE_MB} ميجا`);
      return;
    }

    setUploading(true);
    try {
      const res = await ProfileServices.uploadImage(file);
      updateUser(res.user);
      toast.success("تم تحديث الصورة");
    } catch (err) {
      toast.error(getErrorMessage(err, "تعذر رفع الصورة"));
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveImage = async () => {
    setUploading(true);
    try {
      const res = await ProfileServices.deleteImage();
      updateUser(res.user);
      toast.success("تم حذف الصورة");
    } catch (err) {
      toast.error(getErrorMessage(err, "تعذر حذف الصورة"));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="page profile-page">
      {/* ===== كارت الهيدر ===== */}
      <section className="card profile-hero">
        <div className="profile-cover" aria-hidden />
        <div className="profile-hero-body">
          <div className={`profile-avatar-wrap ${uploading ? "busy" : ""}`}>
            <Avatar name={user.name} imageUrl={user.profileImageUrl} size={104} className="profile-avatar" />
            <button
              type="button"
              className="avatar-edit"
              onClick={() => fileInput.current?.click()}
              disabled={uploading}
              title="تغيير الصورة"
              aria-label="تغيير الصورة"
            >
              📷
            </button>
            <input
              ref={fileInput}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              onChange={handleImage}
            />
          </div>

          <div className="profile-identity">
            <h1>{user.name || "مستخدم"}</h1>
            <p className="muted" dir="ltr">
              {user.userName && user.userName !== user.email ? `@${user.userName} · ` : ""}
              {user.email}
            </p>
            <div className="profile-badges">
              {user.roles.map((r) => (
                <span key={r} className="badge">
                  {ROLE_LABELS[r] ?? r}
                </span>
              ))}
              <span className="badge badge-muted">عضو منذ {format.date(user.createdAt, { gregorianOnly: true })}</span>
            </div>
          </div>

          <div className="profile-hero-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => fileInput.current?.click()}
              disabled={uploading}
            >
              {uploading ? "جاري الرفع..." : "تغيير الصورة"}
            </button>
            {user.profileImageUrl && (
              <button type="button" className="btn btn-danger btn-sm" onClick={handleRemoveImage} disabled={uploading}>
                حذف الصورة
              </button>
            )}
          </div>
        </div>
      </section>

      {/* ===== التابات ===== */}
      <nav className="profile-tabs" role="tablist" aria-label="أقسام البروفايل">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className={tab === t.id ? "active" : ""}
            onClick={() => selectTab(t.id)}
          >
            <span aria-hidden>{t.icon}</span>
            {t.label}
          </button>
        ))}
      </nav>

      <div role="tabpanel">
        {tab === "info" && <InfoTab user={user} />}
        {tab === "security" && <SecurityTab user={user} />}
        {tab === "settings" && <SettingsTab />}
        {tab === "notifications" && <NotificationsTab />}
      </div>
    </div>
  );
};

export default Profile;
