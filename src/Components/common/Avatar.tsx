import React, { useEffect, useState } from "react";
import { resolveImageUrl } from "../../Utils/imageUrl";

interface AvatarProps {
  name?: string | null;
  imageUrl?: string | null;
  size?: number;
  className?: string;
}

// ألوان ثابتة للصورة الافتراضية: كل اسم بياخد نفس اللون دايماً
const COLORS = ["#0f7a55", "#127c8a", "#b7832f", "#c0603f", "#4b5fb8", "#8a4f9e", "#3f6f5e"];

function colorFor(name: string) {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) | 0;
  return COLORS[Math.abs(hash) % COLORS.length];
}

function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0].slice(0, 2);
  // \u200C بيمنع الحروف العربي إنها تتوصل ببعض (م أ بدل مأ)
  return parts[0][0] + "\u200C" + parts[1][0];
}

/**
 * صورة المستخدم. لو مفيش صورة (أو الرابط بايظ) بتظهر الصورة الافتراضية:
 * أول حروف من الاسم على خلفية ملونة، ولو مفيش اسم أيقونة شخص.
 */
const Avatar = ({ name, imageUrl, size = 40, className = "" }: AvatarProps) => {
  const src = resolveImageUrl(imageUrl);
  const [broken, setBroken] = useState(false);

  // لو الصورة اتغيرت نجرّب نحمّلها تاني
  useEffect(() => setBroken(false), [src]);

  const style: React.CSSProperties = { width: size, height: size, fontSize: size * 0.38 };

  if (src && !broken) {
    return (
      <img
        src={src}
        alt={name ?? "صورة المستخدم"}
        className={`avatar ${className}`}
        style={style}
        onError={() => setBroken(true)}
      />
    );
  }

  const initials = name ? initialsOf(name) : "";

  return (
    <span
      className={`avatar avatar-default ${className}`}
      style={{ ...style, backgroundColor: name ? colorFor(name) : "#94a3b8" }}
      role="img"
      aria-label={name ?? "صورة افتراضية"}
    >
      {initials || (
        <svg viewBox="0 0 24 24" width="60%" height="60%" fill="currentColor" aria-hidden>
          <path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10Zm0 2c-4.42 0-8 2.24-8 5v1a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1c0-2.76-3.58-5-8-5Z" />
        </svg>
      )}
    </span>
  );
};

export default Avatar;
