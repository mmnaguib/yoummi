import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { useAuth } from "../../Context/AuthContext";
import { getErrorMessage } from "../../Utils/apiError";
import { ArrowLeft, Lock, Mail, ShieldCheck, User } from "lucide-react";
import AuthField from "./AuthField";

// نفس شروط الباسورد اللي في السيرفر (Program.cs): 6 حروف على الأقل، رقم، وحرف إنجليزي صغير
function validatePassword(password: string): string | null {
  if (password.length < 6) return "كلمة المرور لازم تكون 6 حروف على الأقل";
  if (!/\d/.test(password)) return "كلمة المرور لازم يكون فيها رقم واحد على الأقل";
  if (!/[a-z]/.test(password)) return "كلمة المرور لازم يكون فيها حرف إنجليزي صغير على الأقل";
  return null;
}

/** شروط الباسورد بتتعلم ✓ وهو بيكتب */
const PasswordRules = ({ password }: { password: string }) => {
  const rules = [
    { ok: password.length >= 6, label: "٦ حروف أو أكتر" },
    { ok: /\d/.test(password), label: "رقم" },
    { ok: /[a-z]/.test(password), label: "حرف إنجليزي صغير" },
  ];
  return (
    <ul className="auth-rules" aria-label="شروط كلمة المرور">
      {rules.map((r) => (
        <li key={r.label} className={r.ok ? "ok" : ""}>
          <span aria-hidden>{r.ok ? "✓" : "•"}</span> {r.label}
        </li>
      ))}
    </ul>
  );
};

const RegisterPage = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (name.trim().length < 3) {
      setError("الاسم لازم يكون 3 حروف على الأقل");
      return;
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
      setError(passwordError);
      return;
    }

    if (password !== confirmPassword) {
      setError("كلمتين المرور مش متطابقين");
      return;
    }

    setLoading(true);
    try {
      await register({ name: name.trim(), email: email.trim(), password });
      toast.success("تم إنشاء الحساب بنجاح 🎉");
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "تعذر إنشاء الحساب"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <AuthField
        label="الاسم"
        icon={<User size={18} />}
        type="text"
        autoComplete="name"
        placeholder="اسمك اللي هنناديك بيه"
        required
        minLength={3}
        maxLength={50}
        value={name}
        onChange={(e) => setName(e.target.value)}
      />

      <AuthField
        label="البريد الإلكتروني"
        icon={<Mail size={18} />}
        type="email"
        autoComplete="email"
        inputMode="email"
        dir="ltr"
        placeholder="name@example.com"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />

      <div className="auth-row">
        <AuthField
          label="كلمة المرور"
          icon={<Lock size={18} />}
          type="password"
          autoComplete="new-password"
          dir="ltr"
          placeholder="••••••••"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <AuthField
          label="تأكيد كلمة المرور"
          icon={<ShieldCheck size={18} />}
          type="password"
          autoComplete="new-password"
          dir="ltr"
          placeholder="••••••••"
          required
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />
      </div>

      <PasswordRules password={password} />

      {error && (
        <div role="alert" className="auth-error">
          {error}
        </div>
      )}

      <button type="submit" className="auth-submit" disabled={loading}>
        {loading ? <span className="auth-spinner" aria-hidden /> : null}
        {loading ? "جاري إنشاء الحساب..." : "إنشاء الحساب"}
        {!loading && <ArrowLeft size={18} />}
      </button>
    </form>
  );
};

export default RegisterPage;
