import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { useAuth } from "../../Context/AuthContext";
import { getStartPage } from "../../Context/SettingsContext";
import { getErrorMessage } from "../../Utils/apiError";
import { ArrowLeft, Lock, Mail } from "lucide-react";
import AuthField from "./AuthField";

const LoginPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  // لو كان رايح صفحة محمية قبل ما يدخل، نرجّعه لها
  const redirectTo = (location.state as { from?: string } | null)?.from ?? getStartPage();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const user = await login({ email: email.trim(), password });
      toast.success(`أهلاً ${user.name || ""} 👋`);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "تعذر تسجيل الدخول"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate={false}>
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

      <AuthField
        label="كلمة المرور"
        icon={<Lock size={18} />}
        type="password"
        autoComplete="current-password"
        dir="ltr"
        placeholder="••••••••"
        required
        minLength={6}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />

      {error && (
        <div role="alert" className="auth-error">
          {error}
        </div>
      )}

      <button type="submit" className="auth-submit" disabled={loading}>
        {loading ? <span className="auth-spinner" aria-hidden /> : null}
        {loading ? "جاري الدخول..." : "دخول"}
        {!loading && <ArrowLeft size={18} />}
      </button>
    </form>
  );
};

export default LoginPage;
