import React, { useEffect } from "react";
import "../../assets/styles/planner.css";

interface Props {
  title: string;
  icon?: string;
  onClose: () => void;
  children: React.ReactNode;
  /** لون خلفية الكارت (للملاحظات) */
  className?: string;
  wide?: boolean;
}

/** بوب أب بسيط: بيتقفل بـ Esc أو بالضغط برّه */
const Modal = ({ title, icon, onClose, children, className = "", wide }: Props) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div className="p-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={`p-modal ${wide ? "wide" : ""} ${className}`} role="dialog" aria-modal="true" aria-label={title}>
        <header className="p-modal-head">
          {icon && <span className="p-modal-icon">{icon}</span>}
          <h2>{title}</h2>
          <button type="button" className="p-modal-close" onClick={onClose} aria-label="قفل">
            ×
          </button>
        </header>
        {children}
      </div>
    </div>
  );
};

export default Modal;
