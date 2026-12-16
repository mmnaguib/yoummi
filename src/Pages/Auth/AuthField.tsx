import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

type Props = React.InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  icon: React.ReactNode;
  hint?: string;
};

/** حقل في صفحة الدخول: أيقونة + زرار إظهار الباسورد */
const AuthField = ({ label, icon, hint, type, ...input }: Props) => {
  const [show, setShow] = useState(false);
  const isPassword = type === "password";

  return (
    <label className="auth-field">
      <span className="auth-label">{label}</span>
      <span className="auth-input">
        <span className="auth-input-icon" aria-hidden>
          {icon}
        </span>
        <input {...input} type={isPassword && show ? "text" : type} />
        {isPassword && (
          <button
            type="button"
            className="auth-eye"
            onClick={() => setShow((s) => !s)}
            aria-label={show ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
          >
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </span>
      {hint && <span className="auth-hint">{hint}</span>}
    </label>
  );
};

export default AuthField;
