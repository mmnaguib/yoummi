import React from "react";

interface Props {
  /** من 0 لـ 100 */
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  children?: React.ReactNode;
  className?: string;
}

/** دايرة تقدم بالـ SVG (أنعم من conic-gradient وبتتحرك بسلاسة) */
const Ring = ({ value, size = 64, stroke = 6, color = "var(--primary-green)", children, className = "" }: Props) => {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));

  return (
    <div className={`d-ring ${className}`} style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--track)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v / 100)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          className="d-ring-bar"
        />
      </svg>
      <div className="d-ring-label">{children}</div>
    </div>
  );
};

export default Ring;
