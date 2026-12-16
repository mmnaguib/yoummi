import React from "react";
import { Link, useLocation } from "react-router-dom";
import { BellRing, CheckCircle2, Moon, Sparkles } from "lucide-react";
import LoginPage from "./LoginPage";
import RegisterPage from "./RegisterPage";
import "../../assets/styles/AuthPage.css";

const FEATURES = [
  { icon: <CheckCircle2 size={18} />, text: "مهامك وعاداتك اليومية في مكان واحد" },
  { icon: <Moon size={18} />, text: "صلاتك وأذكارك وورد القرآن" },
  { icon: <BellRing size={18} />, text: "تذكير بالأذان والأذكار حتى والموقع مقفول" },
];

const AuthPage = () => {
  const { pathname } = useLocation();
  const isLogin = pathname === "/login";

  return (
    <div className="auth-shell">
      {/* ===== الجزء التعريفي ===== */}
      <aside className="auth-brand">
        <div className="auth-pattern" aria-hidden />
        <div className="auth-brand-inner">
          <div className="auth-logo">
            <img src="/icons/icon-192.png" alt="" width={56} height={56} />
            <span>يومي</span>
          </div>
          <h1>
            يومك أهدى،
            <br />
            <em>وعبادتك أقرب.</em>
          </h1>
          <p className="auth-tagline">نظّم وقتك، تابع عاداتك، وخلّي ذكر الله جزء ثابت من يومك.</p>
          <ul className="auth-features">
            {FEATURES.map((f) => (
              <li key={f.text}>
                <span className="auth-feature-icon">{f.icon}</span>
                {f.text}
              </li>
            ))}
          </ul>
        </div>
      </aside>

      {/* ===== الفورم ===== */}
      <main className="auth-panel">
        <div className="auth-card">
          <header className="auth-head">
            <span className="auth-kicker">
              <Sparkles size={14} /> {isLogin ? "أهلاً بيك تاني" : "ابدأ رحلتك"}
            </span>
            <h2>{isLogin ? "سجّل دخولك" : "اعمل حساب جديد"}</h2>
            <p className="muted">{isLogin ? "كمّل من حيث وقفت." : "دقيقة واحدة وتبدأ تنظّم يومك."}</p>
          </header>

          <div className="auth-toggle" role="tablist">
            <span className={`auth-toggle-pill ${isLogin ? "" : "right"}`} aria-hidden />
            <Link to="/login" role="tab" aria-selected={isLogin} className={`auth-tab ${isLogin ? "active" : ""}`}>
              تسجيل الدخول
            </Link>
            <Link to="/register" role="tab" aria-selected={!isLogin} className={`auth-tab ${!isLogin ? "active" : ""}`}>
              حساب جديد
            </Link>
          </div>

          <div className="auth-form-content" key={pathname}>
            {isLogin ? <LoginPage /> : <RegisterPage />}
          </div>

          <p className="auth-switch">
            {isLogin ? (
              <>
                معندكش حساب؟ <Link to="/register">اعمل حساب مجاناً</Link>
              </>
            ) : (
              <>
                عندك حساب؟ <Link to="/login">سجّل دخول</Link>
              </>
            )}
          </p>
        </div>
      </main>
    </div>
  );
};

export default AuthPage;
